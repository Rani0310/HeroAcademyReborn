import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// FUN_0044d140(actionOrEntity) supplies the integer the heal magnitude is
// built from: FILD it, then FMUL by RoleBonus (0x154) and by the chain
// falloff accumulator - see steam_heal_region_disasm.txt at 00448250.
// If this returns Power (EntityTypeInfo + 0x140) then the whole heal
// formula is Power x RoleBonus x falloff.
public class DecompileHealBase extends GhidraScript {
    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_heal_base.c"));
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);
        String[][] targets = {
            {"the int the heal magnitude is built from", "0044d140"},
            {"float->int conversion used on the product", "004f30a0"},
            {"max-value getter", "0044dbf0"},
        };
        for (String[] t : targets) {
            Address addr = toAddr(Long.parseLong(t[1], 16));
            Function f = getFunctionAt(addr);
            w.println("// ==== " + t[1] + "  " + t[0] + " ====");
            if (f == null) { w.println("// none"); continue; }
            DecompileResults res = decomp.decompileFunction(f, 180, monitor);
            if (res != null && res.decompileCompleted()) w.println(res.getDecompiledFunction().getC());
            else w.println("// FAILED");
            w.println();
        }
        w.close();
        println("Wrote steam_heal_base.c");
    }
}
