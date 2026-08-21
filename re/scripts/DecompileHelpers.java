import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

public class DecompileHelpers extends GhidraScript {
    @Override
    public void run() throws Exception {
        String[] addrs = {
            "0003c194", // entity/tile lookup by coordinate
            "0010a9fc", // validity predicate (deploy case 2/3)
            "0010ad2c", // validity predicate (deploy case 3/default)
            "0010b32c", // used in deploy case 1
            "0010c9c4", // reachability check near top
            "000f6a8c", // used near top
            "00060374", // coordinate constructor
            "0011bcf8", // state-tagging setter
            "000f2ce8", // case 0 setup
            "000f6600", // case 0: list access
            "000f660c", // case 0: list build
            "000f6624", // case 0: list count
            "000f663c", // case 0: list item access
            "0010c05c", // called in main function body
            "0010b54c", // called in main function body
            "0011bd3c"  // called in main function body
        };

        String outDir = "/private/tmp/claude-501/-Users-user-Documents-git-HeroAcademy/f5ae6880-7141-4894-9ab0-15fa9bffea07/scratchpad/ghidra_out/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "decompiled_helpers.c"));

        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        for (String a : addrs) {
            monitor.checkCancelled();
            Address addr = toAddr(Long.parseLong(a, 16));
            Function f = getFunctionAt(addr);
            if (f == null) {
                try {
                    disassemble(addr);
                    f = createFunction(addr, null);
                }
                catch (Exception e) {
                    // ignore
                }
            }
            w.println("// ==== " + addr + "  " + (f != null ? f.getName(true) : "NO FUNCTION") + " ====");
            if (f == null) {
                w.println("// could not create function here");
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
        println("Wrote " + outDir + "decompiled_helpers.c");
    }
}
