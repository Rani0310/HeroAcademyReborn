import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// Never actually decompiled the tag-value parse-and-store helper itself --
// only inferred its behavior from callers. If it scales the parsed value
// (e.g. divides by 100), that reframes the "(int)Defense" truncation seen
// in the mitigation functions. FUN_0041d090 is the string-equality
// comparator used for every tag-name branch, grabbed for completeness.
public class DecompileParseHelper extends GhidraScript {
    @Override
    public void run() throws Exception {
        String[][] targets = {
            {"parse-float-and-store", "0041d130"},
            {"tag-name-equals", "0041d090"},
            {"parse-int-and-store", "0041d020"},
        };
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_parse_helpers.c"));
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        for (String[] t : targets) {
            Address addr = toAddr(Long.parseLong(t[1], 16));
            Function f = getFunctionAt(addr);
            w.println("// ==== " + t[1] + "  role=" + t[0] + "  " + (f != null ? f.getName() : "NONE") + " ====");
            if (f == null) continue;
            DecompileResults res = decomp.decompileFunction(f, 60, monitor);
            if (res != null && res.decompileCompleted()) {
                w.println(res.getDecompiledFunction().getC());
            }
            else {
                w.println("// FAILED: " + (res != null ? res.getErrorMessage() : "null"));
            }
            w.println();
        }
        w.close();
        println("Wrote " + outDir + "steam_parse_helpers.c");
    }
}
