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

// FUN_00436030 is called from FUN_0042bb40 (case 8, line ~466 of
// steam_damage_candidates.c) guarded by "if (0 < knockback)" -- decompile it
// directly, and find EVERY other caller of it site-wide (not just from the
// one call site inside the attack-resolution function), in case a sibling
// call site handles the negative-knockback ("pull"/whirlwind/magnet) case
// via a different path.
public class DecompileKnockbackAndCallers extends GhidraScript {
    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();

        Address target = toAddr(0x00436030L);
        Function f = getFunctionAt(target);

        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_knockback_apply.c"));
        w.println("// ==== 00436030  " + (f != null ? f.getName() : "NONE") +
                   "  size=" + (f != null ? f.getBody().getNumAddresses() : -1) + " ====");
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);
        if (f != null) {
            DecompileResults res = decomp.decompileFunction(f, 90, monitor);
            if (res != null && res.decompileCompleted()) {
                w.println(res.getDecompiledFunction().getC());
            } else {
                w.println("// FAILED: " + (res != null ? res.getErrorMessage() : "null"));
            }
        }
        w.println();
        w.println("// ==== callers of FUN_00436030 ====");
        if (f != null) {
            ReferenceIterator refs = currentProgram.getReferenceManager().getReferencesTo(target);
            Set<String> seen = new LinkedHashSet<>();
            while (refs.hasNext()) {
                Reference r = refs.next();
                Function caller = getFunctionContaining(r.getFromAddress());
                String key = caller != null
                    ? r.getFromAddress() + "\t" + caller.getEntryPoint() + "\t" + caller.getName() + "\tsize=" + caller.getBody().getNumAddresses()
                    : "(no containing function) from " + r.getFromAddress();
                if (seen.add(key)) w.println("  " + key);
            }
        }
        w.close();
        println("Wrote " + outDir + "steam_knockback_apply.c");
    }
}
