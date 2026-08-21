import ghidra.app.script.GhidraScript;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.FunctionIterator;
import java.io.File;
import java.io.PrintWriter;
import java.io.FileWriter;

public class DumpFunctionIndex extends GhidraScript {
    @Override
    public void run() throws Exception {
        String outDir = "/private/tmp/claude-501/-Users-user-Documents-git-HeroAcademy/f5ae6880-7141-4894-9ab0-15fa9bffea07/scratchpad/ghidra_out/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "function_index.txt"));
        FunctionIterator it = currentProgram.getFunctionManager().getFunctions(true);
        int count = 0;
        while (it.hasNext()) {
            Function f = it.next();
            String qname = f.getSymbol().getName(true);
            w.println(f.getEntryPoint() + "\t" + qname);
            count++;
        }
        w.close();
        println("TOTAL_FUNCTIONS=" + count);
    }
}
