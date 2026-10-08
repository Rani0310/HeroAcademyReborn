import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.address.AddressSetView;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.Instruction;
import ghidra.program.model.listing.InstructionIterator;
import ghidra.program.model.data.StringDataInstance;
import ghidra.program.model.listing.Data;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// Dumps the EntityTypeInfo per-unit-type loader (FUN_0048f220) as a
// tag-string -> struct-offset listing, so fields the README's table doesn't
// cover yet (notably +0x174, used by the heal-apply branch in FUN_00447cd0)
// can be named; plus decompiles the functions that branch calls.
public class DumpStatParserAndHealApply extends GhidraScript {
    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();

        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_stat_offsets.txt"));
        Function parser = getFunctionAt(toAddr(0x0048f220L));
        AddressSetView body = parser.getBody();
        InstructionIterator it = currentProgram.getListing().getInstructions(body, true);
        String lastString = null;
        while (it.hasNext() && !monitor.isCancelled()) {
            Instruction ins = it.next();
            String s = ins.toString();
            // "MOV EDX,0x5233a8" - a pointer to the tag name being compared
            if (s.startsWith("MOV EDX,0x")) {
                try {
                    long v = Long.parseLong(s.substring(s.indexOf("0x") + 2), 16);
                    Data d = getDataAt(toAddr(v));
                    if (d != null && d.hasStringValue()) lastString = d.getDefaultValueRepresentation();
                    else {
                        StringDataInstance sdi = StringDataInstance.getStringDataInstance(d);
                        lastString = (sdi != null) ? sdi.getStringValue() : null;
                    }
                } catch (Exception e) { /* not an address */ }
            }
            // "ADD EDX,0x174" right before the field is passed to a parse helper
            // Fields reach their parse helper either as "ADD EDX,0x174" or
            // "LEA EAX,[EBX + 0x154]" depending on the compiler's choice.
            boolean add = s.matches("ADD E[A-Z][A-Z],0x[0-9a-f]+");
            boolean lea = s.matches("LEA E[A-Z][A-Z],\\[E[A-Z][A-Z] \\+ 0x[0-9a-f]+\\]");
            if ((add || lea) && lastString != null) {
                w.println(ins.getAddress() + "  " + lastString + "  ->  +" + s.substring(s.indexOf("0x")).replace("]", ""));
            }
        }
        w.close();
        println("Wrote steam_stat_offsets.txt");

        PrintWriter c = new PrintWriter(new FileWriter(outDir + "steam_heal_apply.c"));
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);
        String[][] targets = {
            {"called by the 0x30==9/10 branch with field +0x174", "00448600"},
            {"HP pool mutator (damage AND healing)", "004490e0"},
            {"what FUN_0044dfb0 returns (branch condition)", "0044dfb0"},
        };
        for (String[] t : targets) {
            Address addr = toAddr(Long.parseLong(t[1], 16));
            Function f = getFunctionAt(addr);
            c.println("// ==== " + t[1] + "  " + t[0] + " ====");
            if (f == null) { c.println("// no function"); continue; }
            DecompileResults res = decomp.decompileFunction(f, 180, monitor);
            if (res != null && res.decompileCompleted()) c.println(res.getDecompiledFunction().getC());
            else c.println("// FAILED");
            c.println();
        }
        c.close();
        println("Wrote steam_heal_apply.c");
    }
}
