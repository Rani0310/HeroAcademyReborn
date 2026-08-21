import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.address.AddressSetView;
import ghidra.program.model.listing.Function;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.*;

public class FindDamageCode extends GhidraScript {

    private Address minA, maxA;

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
        String outDir = "/private/tmp/claude-501/-Users-user-Documents-git-HeroAcademy/f5ae6880-7141-4894-9ab0-15fa9bffea07/scratchpad/ghidra_out/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "damage_search.txt"));

        AddressSetView all = currentProgram.getMemory().getLoadedAndInitializedAddressSet();
        minA = all.getMinAddress();
        maxA = all.getMaxAddress();

        // Search for likely field-name / ability-name string literals that would
        // sit near damage/combat resolution code, mirroring the "shield" /
        // "spottingBuff" pattern already found (mangled std::string ctor calls
        // referencing plain ASCII literals somewhere in memory).
        String[] needles = {
            "Hitpoints", "Defense", "Power", "Damage", "knockback",
            "ApplyDamage", "TakeDamage", "ResolveAttack", "DealDamage",
            "combo", "Combo", "crit", "Crit"
        };

        for (String needle : needles) {
            byte[] pat = needle.getBytes(StandardCharsets.US_ASCII);
            List<Address> hits = findAllOccurrences(pat, 10);
            w.println("NEEDLE \"" + needle + "\"  hits=" + hits);
            for (Address strAddr : hits) {
                List<Address> refs = findPointersTo(strAddr, 6);
                if (refs.isEmpty()) continue;
                for (Address refAddr : refs) {
                    // find which function contains this reference
                    Function f = getFunctionContaining(refAddr);
                    w.println("  referenced from " + refAddr +
                        (f != null ? "  in function " + f.getEntryPoint() + " " + f.getName(true)
                                    : "  (not inside a known function)"));
                }
            }
        }

        w.close();
        println("Wrote " + outDir + "damage_search.txt");
    }
}
