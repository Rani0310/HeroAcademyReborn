import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.address.AddressSetView;
import ghidra.program.model.listing.Function;
import ghidra.program.model.mem.MemoryBlock;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.*;

public class MapClassVtables extends GhidraScript {

    private Address minA, maxA;
    private Address codeMin, codeMax;

    private List<Address> findAllOccurrences(byte[] pattern, int cap) throws Exception {
        List<Address> hits = new ArrayList<>();
        Address searchFrom = minA;
        while (hits.size() < cap) {
            monitor.checkCancelled();
            Address hit = currentProgram.getMemory().findBytes(searchFrom, maxA, pattern, null, true, monitor);
            if (hit == null) break;
            hits.add(hit);
            try {
                searchFrom = hit.add(1);
            }
            catch (Exception e) {
                break;
            }
        }
        return hits;
    }

    private List<Address> findPointersTo(Address target, int cap) throws Exception {
        long off = target.getOffset();
        byte[] pat = new byte[] {
            (byte) (off & 0xFF), (byte) ((off >> 8) & 0xFF),
            (byte) ((off >> 16) & 0xFF), (byte) ((off >> 24) & 0xFF)
        };
        return findAllOccurrences(pat, cap);
    }

    @Override
    public void run() throws Exception {
        String[] targets = {
            "GameBoard", "Entity", "EntityGrid", "CandidateAction", "ActionResultInfo",
            "ActionLinkEntities", "RNG", "Database", "BuffEffect", "AuraEffect",
            "DeployZone", "DeployInfo", "ProtoEntity", "ProtoGameBoard", "ProtoAttackInfo",
            "PuzzleDialogManager", "AllyAbilityInfo", "Game", "Player"
        };

        String outDir = "/private/tmp/claude-501/-Users-user-Documents-git-HeroAcademy/f5ae6880-7141-4894-9ab0-15fa9bffea07/scratchpad/ghidra_out/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "class_vtables.txt"));

        AddressSetView all = currentProgram.getMemory().getLoadedAndInitializedAddressSet();
        minA = all.getMinAddress();
        maxA = all.getMaxAddress();

        MemoryBlock textBlock = currentProgram.getMemory().getBlock("__text");
        codeMin = textBlock.getStart();
        codeMax = textBlock.getEnd();
        println("Code bounds: " + codeMin + " - " + codeMax);

        for (String name : targets) {
            monitor.checkCancelled();

            String mangled = name.length() + name;
            byte[] nameBytes = mangled.getBytes(StandardCharsets.US_ASCII);
            byte[] pat = new byte[nameBytes.length + 1];
            System.arraycopy(nameBytes, 0, pat, 0, nameBytes.length);

            List<Address> strAddrs = findAllOccurrences(pat, 6);
            if (strAddrs.isEmpty()) {
                w.println("CLASS " + name + "  STRING_NOT_FOUND");
                continue;
            }
            w.println("CLASS " + name + "  nameStringAt=" + strAddrs);

            for (Address strAddr : strAddrs) {
                List<Address> nameRefs = findPointersTo(strAddr, 6);
                for (Address nameFieldAddr : nameRefs) {
                    Address typeinfoAddr = nameFieldAddr.subtract(4);
                    List<Address> tiRefs = findPointersTo(typeinfoAddr, 10);
                    if (tiRefs.isEmpty()) {
                        continue;
                    }
                    w.println("  typeinfo@ " + typeinfoAddr + "  (from nameString " + strAddr + ")");
                    for (Address vtableTypeinfoSlot : tiRefs) {
                        Address vtableStart = vtableTypeinfoSlot.add(4);
                        w.println("    vtable typeinfo-slot@ " + vtableTypeinfoSlot + "  vtableStart=" + vtableStart);
                        for (int i = 0; i < 60; i++) {
                            Address slot = vtableStart.add(i * 4L);
                            long val;
                            try {
                                val = currentProgram.getMemory().getInt(slot) & 0xFFFFFFFFL;
                            }
                            catch (Exception e) {
                                break;
                            }
                            boolean looksLikeThumbCode =
                                (val & 1) != 0 && val >= codeMin.getOffset() && val <= codeMax.getOffset();
                            if (!looksLikeThumbCode) break;

                            Address target = toAddr(val & ~1L);
                            Function f = getFunctionAt(target);
                            if (f == null) {
                                try {
                                    disassemble(target);
                                    f = createFunction(target, null);
                                }
                                catch (Exception e) {
                                    // leave f null; still report the address
                                }
                            }
                            String fname = (f != null) ? f.getName(true) : "(could not create function)";
                            w.println("      [" + i + "] " + slot + " -> " + target + " (thumb)  " + fname);
                        }
                    }
                }
            }
        }
        w.close();
        println("Wrote " + outDir + "class_vtables.txt");
    }
}
