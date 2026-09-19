import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.FunctionIterator;
import ghidra.program.model.listing.Instruction;
import ghidra.program.model.listing.InstructionIterator;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.util.LinkedHashSet;
import java.util.Set;

// Two open questions about healing (see re/README.md "Damage formula" and
// the heal notes):
//
//  1. Does the heal MAGNITUDE use RoleBonus (EntityTypeInfo + 0x154)?
//     The correlation is suggestive (cleric 3.0 vs every other healer 2.0,
//     engineer 0.0) but no read of 0x154 had ever been located. This scans
//     every instruction in the binary for a +0x154 displacement and reports
//     the containing function, so the question is answered by enumeration
//     rather than by grepping whatever happened to be decompiled before.
//
//  2. The "same team -> clamp against (target HP) - 100" overheal cap
//     spotted in FUN_0042bb40's disassembly. Decompiles that function whole
//     (plus FUN_0044e760, which computes the `F` multiplier Power is scaled
//     by, and the HP pool mutator/max-HP getter) so the heal branch can be
//     read in context.
public class DecompileHealPath extends GhidraScript {
    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();

        // --- 1. every +0x154 (RoleBonus) access in the whole binary --------
        PrintWriter x = new PrintWriter(new FileWriter(outDir + "steam_rolebonus_xrefs.txt"));
        Set<String> hitFuncs = new LinkedHashSet<>();
        InstructionIterator insns = currentProgram.getListing().getInstructions(true);
        int n = 0;
        while (insns.hasNext() && !monitor.isCancelled()) {
            Instruction ins = insns.next();
            String s = ins.toString();
            // 0x154 as a struct displacement, e.g. "MOV EAX,dword ptr [ESI + 0x154]"
            if (!s.contains("0x154")) continue;
            Function f = getFunctionContaining(ins.getAddress());
            String fname = f != null ? f.getName() : "<none>";
            x.println(ins.getAddress() + "  " + fname + "  " + s);
            if (f != null) hitFuncs.add(f.getEntryPoint().toString() + " " + fname);
            n++;
        }
        x.println();
        x.println("// " + n + " instructions touching 0x154, in " + hitFuncs.size() + " functions:");
        for (String f : hitFuncs) x.println("//   " + f);
        x.close();
        println("Wrote steam_rolebonus_xrefs.txt (" + n + " hits, " + hitFuncs.size() + " funcs)");

        // --- 2. the heal/damage resolution path, decompiled ---------------
        String[][] targets = {
            {"per-target resolver (heal branch + overheal clamp)", "0042bb40"},
            {"computes the F multiplier Power is scaled by", "0044e760"},
            {"HP pool mutator (damage AND healing)", "004490e0"},
            {"max-value getter used to clamp the pool", "0044dbf0"},
            {"mitigation dispatcher", "00448a70"},
        };
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_heal_path.c"));
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);
        for (String[] t : targets) {
            Address addr = toAddr(Long.parseLong(t[1], 16));
            Function f = getFunctionAt(addr);
            w.println("// ==== " + t[1] + "  " + t[0] + "  " + (f != null ? f.getName() : "NONE") + " ====");
            if (f == null) { w.println("// no function at this address"); continue; }
            DecompileResults res = decomp.decompileFunction(f, 180, monitor);
            if (res != null && res.decompileCompleted()) {
                w.println(res.getDecompiledFunction().getC());
            } else {
                w.println("// FAILED: " + (res != null ? res.getErrorMessage() : "null"));
            }
            w.println();
        }
        w.close();
        println("Wrote steam_heal_path.c");
    }
}
