import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// Projectile-motion hunt: FUN_00433680 is the distance->duration function
// FUN_0042d720 (already decompiled in steam_damage_candidates.c) calls,
// gated on ProjectileInfo's Speed-like field (offset 200). FUN_0048d520 is
// ProjectileInfo's own field-populate function (called right after its
// constructor in steam_stat_loader_annotated.asm), which should reveal the
// exact offset of every ProjectileInfo field (Speed/ArcHeight/MoveType/
// OrientType/AccelerationRate/etc.).
public class DecompileProjectileTargets extends GhidraScript {
    @Override
    public void run() throws Exception {
        String[][] targets = {
            {"distance->duration (called from FUN_0042d720, gated on ProjectileInfo+200)", "00433680"},
            {"ProjectileInfo field populate (called after its ctor in the stat loader)", "0048d520"},
        };
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_projectile_candidates.c"));
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        for (String[] t : targets) {
            Address addr = toAddr(Long.parseLong(t[1], 16));
            Function f = getFunctionAt(addr);
            w.println("// ==== " + t[1] + "  role=" + t[0] + "  " + (f != null ? f.getName() : "NONE") + " ====");
            if (f == null) {
                try {
                    disassemble(addr);
                    f = createFunction(addr, null);
                    w.println("// (function did not exist yet - created via disassemble+createFunction)");
                } catch (Exception e) {
                    w.println("// createFunction failed: " + e);
                }
            }
            if (f == null) { w.println(); continue; }
            DecompileResults res = decomp.decompileFunction(f, 90, monitor);
            if (res != null && res.decompileCompleted()) {
                w.println(res.getDecompiledFunction().getC());
            } else {
                w.println("// FAILED: " + (res != null ? res.getErrorMessage() : "null"));
            }
            w.println();
        }
        w.close();
        println("Wrote " + outDir + "steam_projectile_candidates.c");
    }
}
