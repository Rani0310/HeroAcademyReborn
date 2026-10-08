import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import ghidra.program.model.symbol.Reference;
import ghidra.program.model.symbol.ReferenceIterator;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.util.*;

// FUN_00453320 (GameBoard vtable+0x68, the AOE-radius/bonus-range affected-
// tile gather callback, already summarized in re/README.md) is called from
// FUN_0042bb40's case 8 (attack execution) with radius/rect args -- but none
// of AOEOnlyAtRange/AOEReplaceWithBlockers/ignoresBlockers/MagnetRange/
// Intercept/whirlwind turned up as being read anywhere in the ~34 functions
// that touch EntityTypeInfo+0x204 site-wide. Hypothesis: those flags are
// consumed earlier, during candidate/target-list generation (a different
// code path than execution), which might call the SAME gather callback
// (FUN_00453320) from a different call site, or a sibling. Find every
// xref to FUN_00453320 (and also FUN_00436030's neighbor targeting funcs)
// to see if there's a second caller we haven't looked at yet.
public class FindAOEGatherCallers extends GhidraScript {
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
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_aoe_gather_callers.txt"));
        dumpCallers(w, "FUN_00453320 (AOE gather, vtable+0x68)", 0x00453320L);
        dumpCallers(w, "FUN_00453500 (LOS path collect, vtable+0x6c)", 0x00453500L);
        dumpCallers(w, "FUN_00436030 (apply knockback)", 0x00436030L);
        dumpCallers(w, "FUN_00450b20 (per-target knockback/pull)", 0x00450b20L);
        w.close();
        println("Wrote " + outDir + "steam_aoe_gather_callers.txt");
    }
}
