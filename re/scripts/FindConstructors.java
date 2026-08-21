import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.address.AddressSetView;
import ghidra.program.model.listing.Function;
import ghidra.program.model.mem.MemoryBlock;
import ghidra.program.model.symbol.Reference;
import ghidra.program.model.symbol.ReferenceIterator;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.util.*;

public class FindConstructors extends GhidraScript {

    private Address minA, maxA, codeMin, codeMax;

    private List<Address> findAllOccurrences(byte[] pattern, int cap) throws Exception {
        List<Address> hits = new ArrayList<>();
        Address searchFrom = minA;
        while (hits.size() < cap) {
            monitor.checkCancelled();
            Address hit = currentProgram.getMemory().findBytes(searchFrom, maxA, pattern, null, true, monitor);
            if (hit == null) break;
            hits.add(hit);
            try {
                searchFrom = hit.add(1);
            }
            catch (Exception e) {
                break;
            }
        }
        return hits;
    }

    private List<Address> findPointersTo(Address target, int cap) throws Exception {
        long off = target.getOffset();
        byte[] pat = new byte[] {
            (byte) (off & 0xFF), (byte) ((off >> 8) & 0xFF),
            (byte) ((off >> 16) & 0xFF), (byte) ((off >> 24) & 0xFF)
        };
        return findAllOccurrences(pat, cap);
    }

    @Override
    public void run() throws Exception {
        // Entity's three vtable start addresses, from re/findings/class_vtables.txt
        String[] vtableStarts = { "001080f8", "00107f18" };

        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "entity_constructors.c"));

        AddressSetView all = currentProgram.getMemory().getLoadedAndInitializedAddressSet();
        minA = all.getMinAddress();
        maxA = all.getMaxAddress();
        MemoryBlock textBlock = currentProgram.getMemory().getBlock("__text");
        codeMin = textBlock.getStart();
        codeMax = textBlock.getEnd();

        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        Set<String> seenFuncs = new LinkedHashSet<>();

        // First: check Ghidra's OWN cross-reference database directly (not our
        // raw-byte scanner) - the ARM Constant Reference Analyzer that already
        // ran during full auto-analysis specifically understands MOVW/MOVT
        // constant-materialization pairs and would have recorded real xrefs
        // if that's how these vtable pointers get loaded.
        String[] allVtAddrs = { "0074ec58", "0074ec90", "0074ecc4", "0074ec54", "0074ec8c", "0074ecc0" };
        for (String a : allVtAddrs) {
            Address addr = toAddr(Long.parseLong(a, 16));
            ReferenceIterator refIt = currentProgram.getReferenceManager().getReferencesTo(addr);
            List<Reference> refs = new ArrayList<>();
            while (refIt.hasNext()) refs.add(refIt.next());
            w.println("// ghidra-native-xref " + a + " count=" + refs.size());
            for (Reference r : refs) {
                Address from = r.getFromAddress();
                Function f = getFunctionContaining(from);
                w.println("//    from " + from + " type=" + r.getReferenceType() +
                    (f != null ? " in " + f.getEntryPoint() + " " + f.getName(true) : " (no containing function)"));
            }
        }
        w.println();

        for (String fa : vtableStarts) {
            Address addr = toAddr(Long.parseLong(fa, 16));
            Function f = getFunctionAt(addr);
            if (f == null) {
                w.println("// no function at " + fa);
                continue;
            }
            w.println("// ==== " + f.getEntryPoint() + "  " + f.getName(true) + " ====");
            try {
                DecompileResults res = decomp.decompileFunction(f, 30, monitor);
                if (res != null && res.decompileCompleted() && res.getDecompiledFunction() != null) {
                    w.println(res.getDecompiledFunction().getC());
                }
                else {
                    w.println("// DECOMPILE FAILED: " + (res != null ? res.getErrorMessage() : "null result"));
                }
            }
            catch (Exception e) {
                w.println("// EXCEPTION: " + e.getMessage());
            }
            w.println();
        }
        w.close();
        decomp.dispose();
        println("Wrote " + outDir + "entity_constructors.c, found " + seenFuncs.size() + " candidate functions");
    }
}
