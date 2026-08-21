import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import ghidra.program.model.symbol.Reference;
import ghidra.program.model.symbol.ReferenceIterator;
import java.util.*;

public class FindCallers extends GhidraScript {
    @Override
    public void run() throws Exception {
        // AOE gather, LOS/line gather, and the shared vtable+0x54 validity
        // callback's likely concrete implementation address are not known
        // directly (it's virtual), so start from the two gather functions
        // and GameBoard's ctor/dtor-adjacent large functions instead.
        String[] targets = { "00453320", "00453500" };
        for (String a : targets) {
            Address addr = toAddr(Long.parseLong(a, 16));
            Function target = getFunctionAt(addr);
            println("=== callers of " + a + " (" + (target != null ? target.getName() : "?") + ") ===");
            ReferenceIterator refs = currentProgram.getReferenceManager().getReferencesTo(addr);
            Set<String> seen = new LinkedHashSet<>();
            while (refs.hasNext()) {
                Reference r = refs.next();
                Function caller = getFunctionContaining(r.getFromAddress());
                if (caller != null) {
                    String key = caller.getEntryPoint() + "\t" + caller.getName() + "\tsize=" + caller.getBody().getNumAddresses();
                    if (seen.add(key)) println("  " + key);
                }
                else {
                    println("  (no containing function) from " + r.getFromAddress());
                }
            }
        }
    }
}
