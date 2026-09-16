import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.Instruction;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// FUN_0048d520's decompile shows 12 calls to FUN_0041d090/FUN_0041d0e0 with
// no visible string-literal argument (Ghidra dropped it as an implicit-
// convention artifact). Raw disassembly of the whole function, linearly,
// should still show the literal being pushed/moved just before each CALL -
// same fallback technique already proven in DisasmAroundXrefs.java for the
// stat loader.
public class DisasmProjectileTagChecks extends GhidraScript {
    @Override
    public void run() throws Exception {
        Address start = toAddr(0x0048d520L);
        Function f = getFunctionAt(start);
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_projectile_tag_disasm.asm"));
        if (f == null) {
            w.println("// function not found at " + start);
            w.close();
            return;
        }
        Address end = f.getBody().getMaxAddress();
        w.println("// Raw disassembly of FUN_0048d520, " + start + " - " + end);
        Instruction cur = getInstructionAt(start);
        while (cur != null && cur.getAddress().compareTo(end) <= 0) {
            w.println(cur.getAddress() + "  " + cur);
            cur = cur.getNext();
        }
        w.close();
        println("Wrote " + outDir + "steam_projectile_tag_disasm.asm");
    }
}
