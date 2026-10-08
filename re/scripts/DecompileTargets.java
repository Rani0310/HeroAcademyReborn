import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

public class DecompileTargets extends GhidraScript {
    @Override
    public void run() throws Exception {
        String[] addrs = {
            // ActionResultInfo
            "0007e1c0", "0007e1dc",
            // CandidateAction (unique, excludes shared-base slots)
            "0013ea58", "0013ea74",
            // ActionLinkEntities (unique)
            "00316160", "00315fe4", "00316000", "003167ac", "00316308",
            "001f0500", "001e9c64", "0031631c", "001f0544"
        };

        String outDir = "/private/tmp/claude-501/-Users-user-Documents-git-HeroAcademy/f5ae6880-7141-4894-9ab0-15fa9bffea07/scratchpad/ghidra_out/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "decompiled_core.c"));

        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        for (String a : addrs) {
            monitor.checkCancelled();
            Address addr = toAddr(Long.parseLong(a, 16));
            Function f = getFunctionAt(addr);
            w.println("// ==== " + addr + "  " + (f != null ? f.getName(true) : "NO FUNCTION") + " ====");
            if (f == null) {
                w.println("// skipped, no function defined here");
                w.println();
                continue;
            }
            try {
                DecompileResults res = decomp.decompileFunction(f, 30, monitor);
                if (res != null && res.decompileCompleted() && res.getDecompiledFunction() != null) {
                    w.println(res.getDecompiledFunction().getC());
                }
                else {
                    w.println("// DECOMPILE FAILED: " + (res != null ? res.getErrorMessage() : "null result"));
                }
            }
            catch (Exception e) {
                w.println("// EXCEPTION: " + e.getMessage());
            }
            w.println();
        }
        w.close();
        decomp.dispose();
        println("Wrote " + outDir + "decompiled_core.c");
    }
}
