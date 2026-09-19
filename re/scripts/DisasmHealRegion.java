import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Instruction;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// Raw x87 disassembly around the ONLY two float reads of RoleBonus
// (EntityTypeInfo + 0x154) in the binary, to settle whether it multiplies
// the heal magnitude or is only read and discarded:
//   0044823b  inside FUN_00447cd0 (reached from the combat resolver
//             FUN_0042bb40; the nearby +0x174 read is CanRevive's
//             hpMultiplier, confirmed via the stat parser's tag table)
//   0044e173  inside FUN_0044e160 (a plain getter)
// Also covers the "same team -> clamp" region in FUN_0042bb40 that
// re/README.md describes as an overheal cap against (HP - 100).
public class DisasmHealRegion extends GhidraScript {
    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_heal_region_disasm.txt"));

        long[][] regions = {
            {0x0044823bL, 45, 130, 1},   // center, back, forward, label
            {0x0042c5f0L, 30, 150, 2},   // FUN_0042bb40 after the Power x F multiply
            {0x00448600L, 0, 60, 3},     // the revive apply: does hpMultiplier scale maxHP or the heal amount?
        };
        for (long[] r : regions) {
            Address center = toAddr(r[0]);
            w.println("======== region " + r[3] + ": around " + center + " ========");
            Instruction cur = getInstructionAt(center);
            if (cur == null) { w.println("// no instruction here"); continue; }
            for (int i = 0; i < r[1] && cur != null; i++) {
                Instruction prev = cur.getPrevious();
                if (prev == null) break;
                cur = prev;
            }
            for (int i = 0; i < r[2] && cur != null; i++) {
                String mark = cur.getAddress().equals(center) ? "   <<<< CENTER" : "";
                w.println(cur.getAddress() + "  " + cur.toString() + mark);
                cur = cur.getNext();
            }
            w.println();
        }
        w.close();
        println("Wrote steam_heal_region_disasm.txt");
    }
}
