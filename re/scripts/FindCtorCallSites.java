import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import ghidra.program.model.symbol.Reference;
import ghidra.program.model.symbol.ReferenceIterator;
import java.util.*;

// Unlike FindConstructorsSteam (which found refs to the *vtable pointer* and
// only ever finds the ctor/dtor themselves, since only they touch it),
// this finds real CALL sites of the ctor *functions*. Constructors are
// never virtual, so every call site is a direct CALL instruction in some
// other function -- almost certainly the code that then populates the
// freshly-constructed object with real combat-resolution data.
public class FindCtorCallSites extends GhidraScript {
    @Override
    public void run() throws Exception {
        Map<String, String> targets = new LinkedHashMap<>();
        targets.put("CandidateAction::ctor", "0042a580");
        targets.put("ActionResultInfo::ctor(big)", "00429eb0");
        targets.put("ActionResultInfo::ctor(small)", "00455070");
        targets.put("ActionResultInfo::posthook FUN_0042a050", "0042a050");

        for (Map.Entry<String, String> e : targets.entrySet()) {
            Address addr = toAddr(Long.parseLong(e.getValue(), 16));
            Function target = getFunctionAt(addr);
            println("=== callers of " + e.getKey() + " @" + addr + " (" + (target != null ? target.getName() : "?") + ") ===");
            ReferenceIterator refs = currentProgram.getReferenceManager().getReferencesTo(addr);
            Set<String> seen = new LinkedHashSet<>();
            while (refs.hasNext()) {
                Reference r = refs.next();
                Function caller = getFunctionContaining(r.getFromAddress());
                String key = caller != null
                    ? caller.getEntryPoint() + "\t" + caller.getName() + "\tsize=" + caller.getBody().getNumAddresses()
                    : "(no containing function) from " + r.getFromAddress();
                if (seen.add(key)) println("  " + key);
            }
        }
    }
}
