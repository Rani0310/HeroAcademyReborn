import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import ghidra.program.model.symbol.Reference;
import ghidra.program.model.symbol.ReferenceIterator;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.util.*;

public class FindMoreCallers extends GhidraScript {
    private void dumpCallers(PrintWriter w, String label, long addr) throws Exception {
        Address target = toAddr(addr);
        Function f = getFunctionAt(target);
        w.println("=== callers of " + label + " @" + target + " (" + (f != null ? f.getName() : "NOT A FUNCTION") + ") ===");
        ReferenceIterator refs = currentProgram.getReferenceManager().getReferencesTo(target);
        Set<String> seen = new LinkedHashSet<>();
        while (refs.hasNext()) {
            Reference r = refs.next();
            Function caller = getFunctionContaining(r.getFromAddress());
            String key = caller != null
                ? r.getFromAddress() + "\t" + caller.getEntryPoint() + "\t" + caller.getName() + "\tsize=" + caller.getBody().getNumAddresses()
                : "(no containing function) from " + r.getFromAddress();
            if (seen.add(key)) w.println("  " + key);
        }
        w.println();
    }

    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_more_callers.txt"));
        dumpCallers(w, "FUN_00450a60 (AOE/radial knockback helper)", 0x00450a60L);
        w.close();
        println("Wrote " + outDir + "steam_more_callers.txt");
    }
}
