import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.address.AddressSetView;
import ghidra.program.model.listing.Function;
import ghidra.program.model.mem.MemoryBlock;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.util.*;

public class MsvcVtableWalk extends GhidraScript {

    private Address minA, maxA, codeMin, codeMax;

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
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_vtables.txt"));

        AddressSetView all = currentProgram.getMemory().getLoadedAndInitializedAddressSet();
        minA = all.getMinAddress();
        maxA = all.getMaxAddress();
        MemoryBlock textBlock = currentProgram.getMemory().getBlock(".text");
        codeMin = textBlock.getStart();
        codeMax = textBlock.getEnd();

        Map<String, String> targets = new LinkedHashMap<>();
        targets.put("GameBoard", "0059af4c");
        targets.put("Entity", "00592f10");
        targets.put("CandidateAction", "00592cec");
        targets.put("ActionResultInfo", "00592ccc");
        targets.put("Database", "00592db8");
        targets.put("BuffEffect", "0059b684");
        targets.put("AuraEffect", "00592ef4");
        targets.put("DeployZone", "0059b6d8");
        targets.put("DeployInfo", "00592dd0");
        targets.put("ProtoEntity", "0059b5d0");
        targets.put("ProtoGameBoard", "0059b6b8");
        targets.put("ProtoAttackInfo", "0059b60c");
        targets.put("AllyAbilityInfo", "0059b664");

        for (Map.Entry<String, String> e : targets.entrySet()) {
            Address typeDescAddr = toAddr(Long.parseLong(e.getValue(), 16));
            w.println("=== " + e.getKey() + "  typeDescriptor@" + typeDescAddr + " ===");

            List<Address> locatorHits = findPointersTo(typeDescAddr, 20);
            w.println("  pointers to typeDescriptor (candidate locator.pTypeDescriptor fields): " + locatorHits);

            for (Address hit : locatorHits) {
                Address locatorAddr = hit.subtract(12); // pTypeDescriptor is locator+12
                List<Address> vtableSlotHits = findPointersTo(locatorAddr, 20);
                if (vtableSlotHits.isEmpty()) continue;
                w.println("  locator@" + locatorAddr + "  pointers to it (candidate vtable[-1] slots): " + vtableSlotHits);

                for (Address slot : vtableSlotHits) {
                    Address vtableStart = slot.add(4);
                    w.println("    vtableStart=" + vtableStart);
                    for (int i = 0; i < 40; i++) {
                        Address funcSlot = vtableStart.add(i * 4L);
                        long val;
                        try {
                            val = currentProgram.getMemory().getInt(funcSlot) & 0xFFFFFFFFL;
                        }
                        catch (Exception ex) {
                            break;
                        }
                        if (val < codeMin.getOffset() || val > codeMax.getOffset()) break;
                        Address target = toAddr(val);
                        Function f = getFunctionAt(target);
                        if (f == null) {
                            try {
                                f = createFunction(target, null);
                            }
                            catch (Exception ex) {
                                // leave null
                            }
                        }
                        w.println("      [" + i + "] " + funcSlot + " -> " + target + "  " +
                            (f != null ? f.getName(true) : "(no function)"));
                    }
                }
            }
            w.println();
        }
        w.close();
        println("Wrote " + outDir + "steam_vtables.txt");
    }
}
