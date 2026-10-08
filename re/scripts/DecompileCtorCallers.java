import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// Decompile the real (non-boost-serialization) call sites that construct
// CandidateAction / ActionResultInfo objects, found by FindCtorCallSites.
// The constructors themselves are pure zero-init bookkeeping; the code
// immediately after construction, in these callers, is where real
// combat-resolution values are most likely to be computed and stored.
public class DecompileCtorCallers extends GhidraScript {
    @Override
    public void run() throws Exception {
        String[][] targets = {
            {"post-init-hook", "0042a050"},
            {"CandidateAction-caller", "00435780"},
            {"CandidateAction-caller", "004570c0"},
            {"CandidateAction-caller", "00450610"},
            {"CandidateAction-caller", "0045a510"},
            {"CandidateAction-caller", "00444030"},
            {"ActionResultInfo-caller", "004314e0"},
            {"ActionResultInfo-caller", "00478a10"},
            {"ActionResultInfo-caller", "00478bb0"},
            {"ActionResultInfo-caller", "00478d40"},
        };
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_ctor_callers.c"));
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
        println("Wrote " + outDir + "steam_ctor_callers.c");
    }
}
