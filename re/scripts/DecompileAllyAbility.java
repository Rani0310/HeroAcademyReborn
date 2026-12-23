import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.address.AddressSetView;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.Instruction;
import ghidra.program.model.listing.InstructionIterator;
import ghidra.program.model.mem.Memory;
import ghidra.program.model.mem.MemoryBlock;
import ghidra.program.model.scalar.Scalar;
import ghidra.program.model.symbol.Reference;
import ghidra.program.model.symbol.ReferenceIterator;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.*;

// The ninja's <AllyAbility>TeleportSwap<SwapWithAlly/><RangeModifier>100
// <Cost>0<RequiredTargetState>DeployedToGameBoard</AllyAbility>. The stat
// loader (FUN_0048f220) allocates a 0x34-byte AllyAbilityInfo (vtable
// 0x523c84), stores it at EntityTypeInfo+0x200 and hands it to
// FUN_0048d060 to parse. CantTeleportWith clears bit 0 of
// EntityTypeInfo+0x199. This dumps: the parser (decompiled + annotated raw
// disasm, since Ghidra's C drops x87 math), every function referencing the
// ability's tag strings, every instruction touching +0x200 / bit 0 of
// +0x199, and decompiles the functions that do.
public class DecompileAllyAbility extends GhidraScript {

    private DecompInterface decomp;
    private PrintWriter w;

    private String tryReadAsciiString(Address addr) {
        try {
            Memory mem = currentProgram.getMemory();
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 64; i++) {
                byte b = mem.getByte(addr.add(i));
                if (b == 0) return sb.length() >= 3 ? sb.toString() : null;
                if (b < 0x20 || b > 0x7e) return null;
                sb.append((char) b);
            }
            return null;
        }
        catch (Exception e) {
            return null;
        }
    }

    private void dumpDisasm(Function f) {
        w.println("---- raw disasm " + f.getEntryPoint() + " ----");
        InstructionIterator it = currentProgram.getListing().getInstructions(f.getBody(), true);
        while (it.hasNext()) {
            Instruction ins = it.next();
            StringBuilder line = new StringBuilder();
            line.append(ins.getAddress()).append("  ").append(ins.toString());
            for (int op = 0; op < ins.getNumOperands(); op++) {
                for (Object o : ins.getOpObjects(op)) {
                    if (!(o instanceof Scalar)) continue;
                    long val = ((Scalar) o).getUnsignedValue();
                    if (val <= 0x10000) continue;
                    try {
                        String s = tryReadAsciiString(toAddr(val));
                        if (s != null) line.append("   ; \"").append(s).append("\"");
                    }
                    catch (Exception ex) {
                        // not an address
                    }
                }
            }
            w.println(line);
        }
    }

    private Function functionAt(String hex) {
        Address addr = toAddr(Long.parseLong(hex, 16));
        Function f = getFunctionAt(addr);
        if (f == null) {
            try {
                disassemble(addr);
                f = createFunction(addr, null);
            }
            catch (Exception e) {
                // leave null
            }
        }
        return f;
    }

    private void decompile(Function f, boolean withDisasm) {
        w.println("================= " + f.getEntryPoint() + " " + f.getName()
            + " size=" + f.getBody().getNumAddresses() + " =================");
        DecompileResults res = decomp.decompileFunction(f, 60, monitor);
        if (res != null && res.decompileCompleted()) {
            w.println(res.getDecompiledFunction().getC());
        }
        else {
            w.println("(decompile failed)");
        }
        if (withDisasm) dumpDisasm(f);
        w.println();
    }

    /** Every start address of the exact NUL-terminated string `s` (preceded by a NUL, so "Cost" doesn't match "DeployCost"). */
    private List<Address> findStringStarts(String s) throws Exception {
        List<Address> out = new ArrayList<>();
        AddressSetView all = currentProgram.getMemory().getLoadedAndInitializedAddressSet();
        byte[] body = s.getBytes(StandardCharsets.US_ASCII);
        byte[] pat = new byte[body.length + 1];
        System.arraycopy(body, 0, pat, 0, body.length);
        Address cur = all.getMinAddress();
        Address max = all.getMaxAddress();
        Memory mem = currentProgram.getMemory();
        while (cur != null && cur.compareTo(max) < 0) {
            Address hit = mem.findBytes(cur, max, pat, null, true, monitor);
            if (hit == null) break;
            byte prev = 1;
            try {
                prev = mem.getByte(hit.subtract(1));
            }
            catch (Exception e) {
                prev = 0;
            }
            if (prev == 0) out.add(hit);
            cur = hit.add(1);
        }
        return out;
    }

    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        w = new PrintWriter(new FileWriter(outDir + "steam_ally_ability.c"));
        decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        w.println("######## 1. AllyAbility parser FUN_0048d060 ########");
        Function parser = functionAt("0048d060");
        if (parser != null) decompile(parser, true);

        w.println("######## 2. Tag-string xrefs ########");
        String[] tags = {
            "AllyAbility", "TeleportSwap", "SwapWithAlly", "RangeModifier",
            "RequiredTargetState", "Cost", "CantTeleportWith", "Teleport",
            "Swap", "TeleportEffect", "SwapEffect"
        };
        Set<Function> candidates = new LinkedHashSet<>();
        for (String tag : tags) {
            for (Address strAddr : findStringStarts(tag)) {
                w.println("=== \"" + tag + "\" @" + strAddr + " ===");
                ReferenceIterator refs = currentProgram.getReferenceManager().getReferencesTo(strAddr);
                while (refs.hasNext()) {
                    Reference r = refs.next();
                    Function caller = getFunctionContaining(r.getFromAddress());
                    w.println("  from " + r.getFromAddress() + "  "
                        + (caller != null ? caller.getEntryPoint() + " " + caller.getName()
                            + " size=" + caller.getBody().getNumAddresses() : "(no function)"));
                    if (caller != null) candidates.add(caller);
                }
            }
        }
        w.println();

        w.println("######## 3. Instructions touching +0x200 or +0x199 ########");
        MemoryBlock text = currentProgram.getMemory().getBlock(".text");
        InstructionIterator it = currentProgram.getListing().getInstructions(text.getStart(), true);
        Map<Function, List<String>> offsetHits = new LinkedHashMap<>();
        while (it.hasNext()) {
            monitor.checkCancelled();
            Instruction ins = it.next();
            if (ins.getAddress().compareTo(text.getEnd()) > 0) break;
            String s = ins.toString();
            boolean ally = s.contains("+ 0x200]");
            boolean tele = s.contains("+ 0x199]");
            if (!ally && !tele) continue;
            Function f = getFunctionContaining(ins.getAddress());
            if (f == null) continue;
            offsetHits.computeIfAbsent(f, k -> new ArrayList<>()).add(ins.getAddress() + "  " + s);
        }
        for (Map.Entry<Function, List<String>> e : offsetHits.entrySet()) {
            w.println("=== " + e.getKey().getEntryPoint() + " " + e.getKey().getName()
                + " size=" + e.getKey().getBody().getNumAddresses() + " ===");
            for (String line : e.getValue()) w.println("  " + line);
        }
        w.println();

        w.println("######## 4. Decompiled candidates ########");
        Set<String> skip = new HashSet<>(Arrays.asList("0048f220", "0048d060"));
        for (Function f : candidates) {
            if (skip.contains(f.getEntryPoint().toString())) continue;
            if (f.getBody().getNumAddresses() > 8000) {
                w.println("(skipping huge " + f.getEntryPoint() + ")");
                continue;
            }
            decompile(f, false);
        }
        w.close();
        println("Wrote " + outDir + "steam_ally_ability.c");
    }
}
