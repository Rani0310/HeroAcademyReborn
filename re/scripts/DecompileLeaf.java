import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// FUN_0044c630 is called by both FUN_0044c7b0 and FUN_0044c870 (the buff/
// effect-matching filters) and its result is returned/used directly as the
// final bool -- the single most central leaf found so far in this call
// chain. FUN_0043a940 recurs constantly as well (looks like an "entity type
// info by id" accessor). Also grabbing FUN_00443300 (legality-helper's own
// gate) while here.
public class DecompileLeaf extends GhidraScript {
    @Override
    public void run() throws Exception {
        String[][] targets = {
            {"shared-leaf", "0044c630"},
            {"entity-type-info-accessor", "0043a940"},
            {"legality-helper-gate", "00443300"},
        };
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_leaf.c"));
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        for (String[] t : targets) {
            Address addr = toAddr(Long.parseLong(t[1], 16));
            Function f = getFunctionAt(addr);
            w.println("// ==== " + t[1] + "  role=" + t[0] + "  " + (f != null ? f.getName() : "NONE") + " ====");
            if (f == null) continue;
            DecompileResults res = decomp.decompileFunction(f, 30, monitor);
            if (res != null && res.decompileCompleted()) {
                w.println(res.getDecompiledFunction().getC());
            }
            else {
                w.println("// FAILED: " + (res != null ? res.getErrorMessage() : "null"));
            }
            w.println();
        }
        w.close();
        println("Wrote " + outDir + "steam_leaf.c");
    }
}
