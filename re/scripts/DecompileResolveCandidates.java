import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// FUN_0044c7b0 / FUN_0044c870 are called once per candidate target entity,
// right after an ActionResultInfo is fetched-or-created for it (via the
// small accessor FUN_004314a0), and the bool they return decides whether
// that ActionResultInfo is kept or discarded. FUN_00456b70 gates most of
// the CandidateAction generation call sites. These are the strongest
// remaining leads for where real combat-resolution values get computed.
public class DecompileResolveCandidates extends GhidraScript {
    @Override
    public void run() throws Exception {
        String[][] targets = {
            {"resolve-check-A", "0044c7b0"},
            {"resolve-check-B", "0044c870"},
            {"get-or-create-current-result", "004314a0"},
            {"legality-helper", "00456b70"},
            {"immunity-check", "0044bb10"},
        };
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_resolve_candidates.c"));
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
        println("Wrote " + outDir + "steam_resolve_candidates.c");
    }
}
