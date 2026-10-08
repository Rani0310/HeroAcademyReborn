import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// Batch-decompile every function found by FindAttackInfoStructOffset204.java
// that touches EntityTypeInfo+0x204 (the AttackInfoStruct* field) and isn't
// already covered by an existing findings/*.c dump, so we can grep the
// output for consumption of AOEOnlyAtRange(+0x50), AOEReplaceWithBlockers
// (+0x51), ignoresBlockers(+0x24), MagnetRange(+0x18), Intercept(+0x1c),
// whirlwind(+0x75).
public class DecompileAttackInfoConsumers extends GhidraScript {
    @Override
    public void run() throws Exception {
        String[] addrs = {
            "00431590","00431a00","00435c60","00435df0","00435eb0","00435f70",
            "0043f210","00444aa0","004450d0","00445a70","00445ba0","00445cd0",
            "004460d0","00447cd0","00449820","0044b530","0044d140","0044e760",
            "0044eb30","0044fd00","00450a60","00450b20",
            "004751d0","00475f10","00479810","00479aa0","0047a1d0","0048e7f0"
        };
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_attackinfo_consumers_decompiled.c"));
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
        println("Wrote " + outDir + "steam_attackinfo_consumers_decompiled.c");
    }
}
