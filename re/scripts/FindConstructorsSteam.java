import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import ghidra.program.model.symbol.Reference;
import ghidra.program.model.symbol.ReferenceIterator;
import java.util.*;

public class FindConstructorsSteam extends GhidraScript {
    @Override
    public void run() throws Exception {
        // vtableStart addresses already recovered for these classes
        Map<String, String> targets = new LinkedHashMap<>();
        targets.put("CandidateAction", "0051d868");
        targets.put("ActionResultInfo", "0051d87c");

        for (Map.Entry<String, String> e : targets.entrySet()) {
            Address vtStart = toAddr(Long.parseLong(e.getValue(), 16));
            println("=== " + e.getKey() + " vtableStart@" + vtStart + " referenced from: ===");
            ReferenceIterator refs = currentProgram.getReferenceManager().getReferencesTo(vtStart);
            Set<String> seen = new LinkedHashSet<>();
            while (refs.hasNext()) {
                Reference r = refs.next();
                Function caller = getFunctionContaining(r.getFromAddress());
                String key = caller != null
                    ? caller.getEntryPoint() + "\t" + caller.getName() + "\tsize=" + caller.getBody().getNumAddresses()
                    : "(no function) from " + r.getFromAddress();
                if (seen.add(key)) println("  " + key);
            }
        }
    }
}
