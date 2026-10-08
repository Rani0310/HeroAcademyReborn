import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Data;
import ghidra.program.model.listing.DataIterator;
import ghidra.program.model.listing.Function;
import ghidra.program.model.symbol.Reference;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.util.LinkedHashSet;
import java.util.Set;

// Finds whoever builds the floating damage/heal numbers: the code that
// names damageflyout.fnt / healingflyout.fnt (and the "+300"/"-300" format
// strings sitting beside them in the string table). Wanted: which font goes
// with which event, whether the number carries a sign, and how the label is
// positioned/animated.
public class DecompileFlyout extends GhidraScript {
    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_flyout.c"));
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        String[] wanted = {"damageflyout.fnt", "healingflyout.fnt", "+300", "-300", "scoreflyout.fnt"};
        Set<Function> funcs = new LinkedHashSet<>();
        DataIterator it = currentProgram.getListing().getDefinedData(true);
        while (it.hasNext() && !monitor.isCancelled()) {
            Data d = it.next();
            if (!d.hasStringValue()) continue;
            String v = String.valueOf(d.getValue());
            boolean hit = false;
            for (String s : wanted) if (s.equals(v)) hit = true;
            if (!hit) continue;
            w.println("// string \"" + v + "\" at " + d.getAddress());
            for (Reference r : getReferencesTo(d.getAddress())) {
                Function f = getFunctionContaining(r.getFromAddress());
                w.println("//    referenced from " + r.getFromAddress()
                        + (f != null ? "  in " + f.getName() : "  <no function>"));
                if (f != null) funcs.add(f);
            }
        }
        w.println();
        for (Function f : funcs) {
            w.println("// ==== " + f.getEntryPoint() + "  " + f.getName() + " ====");
            DecompileResults res = decomp.decompileFunction(f, 180, monitor);
            if (res != null && res.decompileCompleted()) w.println(res.getDecompiledFunction().getC());
            else w.println("// FAILED");
            w.println();
        }
        w.close();
        println("Wrote steam_flyout.c for " + funcs.size() + " functions");
    }
}
