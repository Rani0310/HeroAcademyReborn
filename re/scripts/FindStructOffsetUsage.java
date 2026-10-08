import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.AddressSetView;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.Instruction;
import ghidra.program.model.listing.InstructionIterator;
import ghidra.program.model.mem.MemoryBlock;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// Now that FUN_0048f220's dispatch chain has pinned down the EntityTypeInfo
// struct layout (Hitpoints=0x134, Defense=0x138, Resist=0x13c, Power=0x140,
// MoveRange=0x144, DamageType=0x160, MaxCharge=0x17c), the damage formula
// search becomes mechanical: find every function that touches 2+ of these
// offsets. Any function referencing both Power(0x140) and Defense(0x138)
// is an extremely strong damage-formula candidate.
public class FindStructOffsetUsage extends GhidraScript {

    private static final Map<String, String> OFFSET_NAMES = new LinkedHashMap<>();
    static {
        OFFSET_NAMES.put("0x134", "Hitpoints");
        OFFSET_NAMES.put("0x138", "Defense");
        OFFSET_NAMES.put("0x13c", "Resist");
        OFFSET_NAMES.put("0x140", "Power");
        OFFSET_NAMES.put("0x144", "MoveRange");
        OFFSET_NAMES.put("0x160", "DamageType");
        OFFSET_NAMES.put("0x17c", "MaxCharge");
        OFFSET_NAMES.put("0x194", "BigAttackMultiplierThreshold");
    }

    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_struct_offset_usage.txt"));

        MemoryBlock textBlock = currentProgram.getMemory().getBlock(".text");
        Pattern pat = Pattern.compile("\\+ (0x[0-9a-f]+)\\]");

        // functionEntry -> set of offset-names touched, plus example lines
        Map<String, Set<String>> funcOffsets = new LinkedHashMap<>();
        Map<String, List<String>> funcLines = new LinkedHashMap<>();

        InstructionIterator it = currentProgram.getListing().getInstructions(textBlock.getStart(), true);
        int count = 0;
        while (it.hasNext()) {
            monitor.checkCancelled();
            Instruction ins = it.next();
            if (ins.getAddress().compareTo(textBlock.getEnd()) > 0) break;
            count++;
            String text = ins.toString();
            if (!text.contains("0x")) continue;
            Matcher m = pat.matcher(text);
            while (m.find()) {
                String off = m.group(1);
                String name = OFFSET_NAMES.get(off);
                if (name == null) continue;
                Function f = getFunctionContaining(ins.getAddress());
                String key = f != null ? (f.getEntryPoint() + "\t" + f.getName()) : ("(none) " + ins.getAddress());
                funcOffsets.computeIfAbsent(key, k -> new TreeSet<>()).add(name);
                funcLines.computeIfAbsent(key, k -> new ArrayList<>());
                if (funcLines.get(key).size() < 8) {
                    funcLines.get(key).add(ins.getAddress() + "  " + text + "  [" + name + "]");
                }
            }
        }

        w.println("scanned " + count + " instructions in .text\n");

        // Sort functions by how many distinct target fields they touch, descending
        List<Map.Entry<String, Set<String>>> entries = new ArrayList<>(funcOffsets.entrySet());
        entries.sort((a, b) -> b.getValue().size() - a.getValue().size());

        for (Map.Entry<String, Set<String>> e : entries) {
            w.println("=== " + e.getKey() + "  fields=" + e.getValue() + " ===");
            for (String line : funcLines.get(e.getKey())) {
                w.println("  " + line);
            }
            w.println();
        }

        w.close();
        println("Wrote " + outDir + "steam_struct_offset_usage.txt, scanned " + count + " instructions, " + entries.size() + " functions matched");
    }
}
