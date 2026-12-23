import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.address.AddressSetView;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.Instruction;
import ghidra.program.model.listing.InstructionIterator;
import ghidra.program.model.mem.Memory;
import ghidra.program.model.scalar.Scalar;
import ghidra.program.model.symbol.Reference;
import ghidra.program.model.symbol.ReferenceIterator;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.*;

// Third pass on the ninja's TeleportSwap (see DecompileAllyAbility*.java):
// the range helpers FUN_00445570 compares against (FUN_0044e6e0 /
// FUN_0044dff0), the post-action hook FUN_0044e890 and result recorder
// FUN_004314e0 FUN_004486a0 calls, the swap-target enumerator
// FUN_00444720, the UI caller FUN_00477d10 and the action dispatcher
// FUN_0042bb40 that calls canUse/execute - plus whatever references the
// "Effects/Teleport01" / "abilityReticle" / "AllyReticle01_*" strings.
public class DecompileAllyAbilityFlow extends GhidraScript {

    private DecompInterface decomp;

    private String tryReadAsciiString(Address addr) {
        try {
            Memory mem = currentProgram.getMemory();
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 80; i++) {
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

    private void dumpDisasm(PrintWriter w, Function f) {
        w.println("---- raw disasm ----");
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

    private void dump(PrintWriter w, Function f, boolean withDisasm) {
        w.println("================= " + f.getEntryPoint() + " " + f.getName()
            + " size=" + f.getBody().getNumAddresses() + " =================");
        w.println("callers:");
        ReferenceIterator refs = currentProgram.getReferenceManager().getReferencesTo(f.getEntryPoint());
        int n = 0;
        while (refs.hasNext() && n < 25) {
            Reference r = refs.next();
            Function c = getFunctionContaining(r.getFromAddress());
            w.println("  " + r.getFromAddress() + "  "
                + (c != null ? c.getEntryPoint() + " " + c.getName() + " size=" + c.getBody().getNumAddresses() : "(none)"));
            n++;
        }
        DecompileResults res = decomp.decompileFunction(f, 180, monitor);
        if (res != null && res.decompileCompleted()) {
            w.println(res.getDecompiledFunction().getC());
        }
        else {
            w.println("(decompile failed)");
        }
        if (withDisasm) dumpDisasm(w, f);
        w.println();
    }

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
            byte prev;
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
        decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_ally_ability_flow.c"));
        String[][] small = {
            { "0044e6e0", "d" }, { "0044dff0", "d" }, { "0044e890", "" },
            { "004314e0", "" }, { "00444720", "" }, { "00456b70", "" },
        };
        for (String[] s : small) {
            Function f = functionAt(s[0]);
            if (f != null) dump(w, f, s[1].equals("d"));
        }

        w.println("######## string xrefs ########");
        String[] strs = {
            "Effects/Teleport01", "abilityReticle", "AllyReticle01_OutsideRing.png",
            "AllyReticle01_InsideRing.png", "healReticle", "attackReticle"
        };
        Set<Function> strFuncs = new LinkedHashSet<>();
        for (String s : strs) {
            for (Address a : findStringStarts(s)) {
                w.println("=== \"" + s + "\" @" + a + " ===");
                ReferenceIterator refs = currentProgram.getReferenceManager().getReferencesTo(a);
                while (refs.hasNext()) {
                    Reference r = refs.next();
                    Function c = getFunctionContaining(r.getFromAddress());
                    w.println("  from " + r.getFromAddress() + "  "
                        + (c != null ? c.getEntryPoint() + " " + c.getName() + " size=" + c.getBody().getNumAddresses() : "(none)"));
                    if (c != null) strFuncs.add(c);
                }
            }
        }
        w.println();
        for (Function f : strFuncs) {
            if (f.getBody().getNumAddresses() > 6000) {
                w.println("(" + f.getEntryPoint() + " too big, see its own file)");
                PrintWriter b = new PrintWriter(new FileWriter(outDir + "steam_ally_ability_big_" + f.getEntryPoint() + ".c"));
                dump(b, f, false);
                b.close();
                continue;
            }
            dump(w, f, false);
        }
        w.close();

        String[] big = { "0042bb40", "00477d10" };
        for (String hex : big) {
            Function f = functionAt(hex);
            if (f == null) continue;
            PrintWriter b = new PrintWriter(new FileWriter(outDir + "steam_ally_ability_big_" + hex + ".c"));
            dump(b, f, false);
            b.close();
        }
        println("Wrote steam_ally_ability_flow.c + big files");
    }
}
