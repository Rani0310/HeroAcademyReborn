import ghidra.app.script.GhidraScript;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.FunctionIterator;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

public class DumpAllNamedFunctions extends GhidraScript {
    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_named_functions.txt"));
        FunctionIterator it = currentProgram.getFunctionManager().getFunctions(true);
        int total = 0, named = 0;
        while (it.hasNext()) {
            Function f = it.next();
            total++;
            if (!f.getName().startsWith("FUN_")) {
                w.println(f.getEntryPoint() + "\t" + f.getName());
                named++;
            }
        }
        w.close();
        println("total=" + total + " named=" + named);
    }
}
