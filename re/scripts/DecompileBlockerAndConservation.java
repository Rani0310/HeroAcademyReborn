import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// FUN_0044f440 is the "find blocker" query called from FUN_00445cd0's
// AOEReplaceWithBlockers(+0x51) branch. Decompile it directly to see what
// "blocker" means (LOS-based? adjacency-based?) and whether ignoresBlockers
// (+0x24) gates it. Also grab FUN_0044f810's caller context isn't needed;
// instead re-check a couple of functions we haven't fully read yet for
// AOEDamageConservation (+0x4c) consumption.
public class DecompileBlockerAndConservation extends GhidraScript {
    @Override
    public void run() throws Exception {
        String[] addrs = { "0044f440" };
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_blocker_query.c"));
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);
        for (String a : addrs) {
            Address addr = toAddr(Long.parseLong(a, 16));
            Function f = getFunctionAt(addr);
            w.println("// ==== " + a + "  " + (f != null ? f.getName() : "NONE") +
                       "  size=" + (f != null ? f.getBody().getNumAddresses() : -1) + " ====");
            if (f == null) { w.println(); continue; }
            DecompileResults res = decomp.decompileFunction(f, 90, monitor);
            if (res != null && res.decompileCompleted()) {
                w.println(res.getDecompiledFunction().getC());
            } else {
                w.println("// FAILED: " + (res != null ? res.getErrorMessage() : "null"));
            }
            w.println();
        }
        w.close();
        println("Wrote " + outDir + "steam_blocker_query.c");
    }
}
