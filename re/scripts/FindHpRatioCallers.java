import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import ghidra.program.model.symbol.Reference;
import ghidra.program.model.symbol.ReferenceIterator;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.util.*;

// re/README.md's damage-formula work found FUN_0044dbf0(entity, 0) as the
// max-value getter for the pool mutated at instance offset 0x38 (current
// HP), used by FUN_004490e0 (generic "add signed delta, clamp to [0,max]").
// Any hp-fraction-based decision (health bar fill, IdleWeak/IdleFull
// selection, AI logic, ...) almost certainly calls this same getter to get
// the denominator - so every caller of FUN_0044dbf0 is a candidate, and one
// of them should be the animation-state picker that stores AnimType 1
// (IdleWeak) or 3 (IdleFull) (see steam_idle_anim_decompiled.c's
// FUN_00404120 for the enum values).
public class FindHpRatioCallers extends GhidraScript {
    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();

        Address target = toAddr(0x0044dbf0L);
        Function targetFn = getFunctionAt(target);
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_hp_ratio_callers.txt"));
        w.println("=== callers of FUN_0044dbf0 (" + (targetFn != null ? targetFn.getName() : "not a function") + ") ===");

        Set<Function> callers = new LinkedHashSet<>();
        ReferenceIterator refs = currentProgram.getReferenceManager().getReferencesTo(target);
        while (refs.hasNext()) {
            Reference r = refs.next();
            Function caller = getFunctionContaining(r.getFromAddress());
            String key = caller != null
                ? r.getFromAddress() + "\t" + caller.getEntryPoint() + "\t" + caller.getName() + "\tsize=" + caller.getBody().getNumAddresses()
                : "(no containing function) from " + r.getFromAddress();
            w.println("  " + key);
            if (caller != null) callers.add(caller);
        }

        // Also FUN_004490e0 itself (the pool mutator) - its callers are
        // every place HP (or another pool through the same generic
        // mutator) actually changes, which is a different and possibly
        // more useful list than the getter's callers.
        Address target2 = toAddr(0x004490e0L);
        Function targetFn2 = getFunctionAt(target2);
        w.println();
        w.println("=== callers of FUN_004490e0 (" + (targetFn2 != null ? targetFn2.getName() : "not a function") + ") ===");
        ReferenceIterator refs2 = currentProgram.getReferenceManager().getReferencesTo(target2);
        while (refs2.hasNext()) {
            Reference r = refs2.next();
            Function caller = getFunctionContaining(r.getFromAddress());
            String key = caller != null
                ? r.getFromAddress() + "\t" + caller.getEntryPoint() + "\t" + caller.getName() + "\tsize=" + caller.getBody().getNumAddresses()
                : "(no containing function) from " + r.getFromAddress();
            w.println("  " + key);
        }

        w.close();
        println("Wrote " + outDir + "steam_hp_ratio_callers.txt");

        PrintWriter wc = new PrintWriter(new FileWriter(outDir + "steam_hp_ratio_callers_decompiled.c"));
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);
        for (Function f : callers) {
            wc.println("// ================= " + f.getEntryPoint() + " " + f.getName() + " =================");
            DecompileResults res = decomp.decompileFunction(f, 60, monitor);
            if (res != null && res.decompileCompleted()) {
                wc.println(res.getDecompiledFunction().getC());
            } else {
                wc.println("// decompile failed");
            }
            wc.println();
        }
        wc.close();
        println("Wrote " + outDir + "steam_hp_ratio_callers_decompiled.c");
    }
}
