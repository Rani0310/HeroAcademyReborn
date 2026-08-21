import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import ghidra.program.model.symbol.Reference;
import ghidra.program.model.symbol.ReferenceIterator;
import java.util.*;

public class CountCallers extends GhidraScript {
    @Override
    public void run() throws Exception {
        String[] targets = { "004490e0", "00448a70", "0044dbf0", "00449180" };
        for (String hex : targets) {
            Address addr = toAddr(Long.parseLong(hex, 16));
            println("=== callers of " + hex + " ===");
            ReferenceIterator refs = currentProgram.getReferenceManager().getReferencesTo(addr);
            Set<String> seen = new LinkedHashSet<>();
            while (refs.hasNext()) {
                Reference r = refs.next();
                Function caller = getFunctionContaining(r.getFromAddress());
                String key = caller != null
                    ? caller.getEntryPoint() + "\t" + caller.getName()
                    : "(none) " + r.getFromAddress();
                seen.add(key);
            }
            for (String s : seen) println("  " + s);
            println("  total distinct callers: " + seen.size());
        }
    }
}
