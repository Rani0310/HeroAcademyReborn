import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.address.AddressSetView;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.Instruction;
import ghidra.program.model.listing.InstructionIterator;
import ghidra.program.model.scalar.Scalar;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.util.*;

// Whole-.text scan for every instruction whose operand contains the scalar
// constant 0x204 (the EntityTypeInfo -> AttackInfoStruct* pointer field
// offset, confirmed via FUN_0048dd80's write site and FUN_0042bb40's several
// read sites). Existing decompiled dumps in re/findings/*.c only cover a
// handful of already-decompiled functions and were shown (by grepping all of
// them for "0x204") to be missing consumption of the AOEOnlyAtRange(+0x50),
// AOEReplaceWithBlockers(+0x51), ignoresBlockers(+0x24), MagnetRange(+0x18),
// Intercept(+0x1c), whirlwind(+0x75) fields entirely -- so this finds every
// OTHER function in the whole binary that touches offset 0x204 at all, as
// candidates to decompile next.
public class FindAttackInfoStructOffset204 extends GhidraScript {
    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_attackinfo_offset204_sitewide.txt"));

        AddressSetView all = currentProgram.getMemory().getExecuteSet();
        InstructionIterator it = currentProgram.getListing().getInstructions(all, true);
        Set<String> functionsSeen = new LinkedHashSet<>();
        int count = 0;
        while (it.hasNext()) {
            Instruction ins = it.next();
            boolean has204 = false;
            int n = ins.getNumOperands();
            for (int op = 0; op < n && !has204; op++) {
                Object[] objs = ins.getOpObjects(op);
                for (Object o : objs) {
                    if (o instanceof Scalar) {
                        Scalar s = (Scalar) o;
                        if (s.getUnsignedValue() == 0x204L) {
                            has204 = true;
                            break;
                        }
                    }
                }
            }
            if (has204) {
                count++;
                Function f = getFunctionContaining(ins.getAddress());
                String fname = f != null ? f.getName() + "@" + f.getEntryPoint() : "(none)";
                w.println(ins.getAddress() + "  " + ins + "   in " + fname);
                if (f != null) functionsSeen.add(f.getEntryPoint().toString() + "\t" + f.getName());
            }
        }
        w.println();
        w.println("=== " + count + " instructions, " + functionsSeen.size() + " distinct containing functions ===");
        for (String s : functionsSeen) w.println(s);
        w.close();
        println("Wrote " + outDir + "steam_attackinfo_offset204_sitewide.txt : " + count + " hits, " + functionsSeen.size() + " functions");
    }
}
