import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.address.AddressSetView;
import ghidra.program.model.listing.Function;
import ghidra.program.model.symbol.Reference;
import ghidra.program.model.symbol.ReferenceIterator;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.*;

// database.xml tag names (Power, Defense, ...) appear as literal ASCII
// strings in .rdata (confirmed via `strings -t x` on the unpacked exe).
// The XML-loading code that reads each tag must reference that string
// constant directly (e.g. to call a "get child by name" lookup), so
// finding xrefs to each string address pinpoints the Database-record
// parsing code -- and the struct-offset it stores the parsed value into
// tells us, definitively, which stat lives at which offset on the
// EntityTypeInfo record found via FUN_0043a940.
public class FindStatTagXrefs extends GhidraScript {

    private Address minA, maxA;

    private Address findString(String s) throws Exception {
        byte[] pat = (s + "\0").getBytes(StandardCharsets.US_ASCII);
        return currentProgram.getMemory().findBytes(minA, maxA, pat, null, true, monitor);
    }

    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_stat_tag_xrefs.txt"));

        AddressSetView all = currentProgram.getMemory().getLoadedAndInitializedAddressSet();
        minA = all.getMinAddress();
        maxA = all.getMaxAddress();

        String[] tags = {
            "Power", "Defense", "Resist", "Hitpoints", "MoveRange",
            "DamageType", "BigAttackMultiplierThreshold", "ActionCost",
            "MinRange", "MaxRange", "AOERadius", "RangeModifier"
        };

        for (String tag : tags) {
            Address strAddr = findString(tag);
            w.println("=== \"" + tag + "\" @" + strAddr + " ===");
            if (strAddr == null) continue;
            ReferenceIterator refs = currentProgram.getReferenceManager().getReferencesTo(strAddr);
            Set<String> seen = new LinkedHashSet<>();
            while (refs.hasNext()) {
                Reference r = refs.next();
                Function caller = getFunctionContaining(r.getFromAddress());
                String key = caller != null
                    ? r.getFromAddress() + "\t" + caller.getEntryPoint() + "\t" + caller.getName() + "\tsize=" + caller.getBody().getNumAddresses()
                    : "(no containing function) from " + r.getFromAddress();
                if (seen.add(key)) w.println("  " + key);
            }
        }
        w.close();
        println("Wrote " + outDir + "steam_stat_tag_xrefs.txt");
    }
}
