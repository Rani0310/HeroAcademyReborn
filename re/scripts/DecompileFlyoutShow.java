import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.FunctionIterator;
import ghidra.program.model.symbol.Reference;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.util.LinkedHashSet;
import java.util.Set;

// FUN_0047a1d0 only PRE-ALLOCATES the flyout label pool (10 damage + 10
// healing labels, built with placeholder text). The real text, position and
// motion are set wherever the pool is used. Finds CCLabelBMFont::setString
// and decompiles its callers in the same region, plus prints the two float
// globals the pool setup uses (label scale and anchor point).
public class DecompileFlyoutShow extends GhidraScript {
    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_flyout_show.c"));

        w.println("// label scale  _DAT_0052c250 = " + getFloat(toAddr(0x0052c250L)));
        w.println("// anchor point _DAT_0052c6a8 = " + getFloat(toAddr(0x0052c6a8L)));
        w.println();

        Function setString = null;
        FunctionIterator fit = currentProgram.getFunctionManager().getFunctions(true);
        while (fit.hasNext()) {
            Function f = fit.next();
            String n = f.getName();
            if (n.contains("CCLabelBMFont") && n.contains("setString")) { setString = f; break; }
        }
        if (setString == null) { w.println("// CCLabelBMFont::setString not found"); }
        else {
            w.println("// setString = " + setString.getEntryPoint() + " " + setString.getName());
            Set<Function> callers = new LinkedHashSet<>();
            for (Reference r : getReferencesTo(setString.getEntryPoint())) {
                Function c = getFunctionContaining(r.getFromAddress());
                if (c == null) continue;
                long a = c.getEntryPoint().getOffset();
                if (a >= 0x00470000L && a < 0x00490000L) callers.add(c);
            }
            DecompInterface decomp = new DecompInterface();
            decomp.openProgram(currentProgram);
            for (Function c : callers) {
                w.println("// ==== " + c.getEntryPoint() + "  " + c.getName() + " ====");
                DecompileResults res = decomp.decompileFunction(c, 180, monitor);
                if (res != null && res.decompileCompleted()) w.println(res.getDecompiledFunction().getC());
                else w.println("// FAILED");
                w.println();
            }
            println("callers decompiled: " + callers.size());
        }
        w.close();
        println("Wrote steam_flyout_show.c");
    }
}
