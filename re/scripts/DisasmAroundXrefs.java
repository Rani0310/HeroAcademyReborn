import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Instruction;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// The decompiled C for FUN_0048f220 didn't render the tag-name string
// literals inline (unlike FUN_004287e0's text-field calls, which did) --
// so fall back to raw disassembly around each known xref address to see
// the actual instructions: which helper gets called with the tag name,
// and critically, what register/stack slot receives the result and which
// struct offset it then gets stored to.
public class DisasmAroundXrefs extends GhidraScript {

    private void dumpWindow(PrintWriter w, String label, String hexAddr, int before, int after) throws Exception {
        Address center = toAddr(Long.parseLong(hexAddr, 16));
        w.println("=== " + label + " @" + hexAddr + " ===");
        Instruction ins = getInstructionAt(center);
        if (ins == null) {
            ins = getInstructionContaining(center);
        }
        if (ins == null) {
            w.println("  (no instruction found)");
            return;
        }
        // walk back
        Instruction cur = ins;
        for (int i = 0; i < before && cur != null; i++) {
            Instruction prev = cur.getPrevious();
            cur = prev;
        }
        if (cur == null) cur = ins;
        int total = before + after + 1;
        for (int i = 0; i < total && cur != null; i++) {
            String marker = cur.getAddress().equals(ins.getAddress()) ? " <== XREF" : "";
            w.println("  " + cur.getAddress() + "  " + cur + marker);
            cur = cur.getNext();
        }
        w.println();
    }

    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_stat_disasm_windows.txt"));

        dumpWindow(w, "Power", "0048f679", 20, 15);
        dumpWindow(w, "Hitpoints", "0048f610", 20, 15);
        dumpWindow(w, "MoveRange", "0048f69c", 20, 15);
        dumpWindow(w, "MinRange", "0048f6bf", 20, 15);
        dumpWindow(w, "MaxRange", "0048f6e2", 20, 15);
        dumpWindow(w, "AOERadius", "0048f705", 20, 15);
        dumpWindow(w, "DamageType", "0048f879", 20, 15);
        dumpWindow(w, "BigAttackMultiplierThreshold", "0049002a", 20, 15);

        w.close();
        println("Wrote " + outDir + "steam_stat_disasm_windows.txt");
    }
}
