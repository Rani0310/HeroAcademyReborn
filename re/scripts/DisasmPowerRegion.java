import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Instruction;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// Raw x87 disassembly (not decompiled C) around the confirmed Power
// (0x140) read at 0042c577 through the DamageType (0x160) read at
// 0042c5c2 and the FUN_00448a70 call just after, inside FUN_0042bb40.
// The decompiler's x87-stack reconstruction was ambiguous here; the raw
// FLD/FSTP/FMUL/FSUB sequence should settle it directly.
public class DisasmPowerRegion extends GhidraScript {
    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_power_region_disasm.txt"));

        Address center = toAddr(0x0042c577L);
        Instruction ins = getInstructionAt(center);
        // walk back ~40 instructions
        Instruction cur = ins;
        for (int i = 0; i < 40 && cur != null; i++) {
            Instruction prev = cur.getPrevious();
            if (prev == null) break;
            cur = prev;
        }
        for (int i = 0; i < 110 && cur != null; i++) {
            String marker = "";
            if (cur.getAddress().equals(toAddr(0x0042c577L))) marker = "  <== Power read (0x140)";
            if (cur.getAddress().equals(toAddr(0x0042c5c2L))) marker = "  <== DamageType read (0x160)";
            w.println(cur.getAddress() + "  " + cur + marker);
            cur = cur.getNext();
        }
        w.close();
        println("Wrote " + outDir + "steam_power_region_disasm.txt");
    }
}
