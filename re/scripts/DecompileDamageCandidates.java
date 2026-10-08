import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// Strongest damage-formula candidates found via struct-offset cross
// reference: FUN_0042bb40 touches Hitpoints+Power+DamageType (and is
// called right after CandidateAction construction in FUN_00435780).
// FUN_0042d720 touches BigAttackMultiplierThreshold(as float)+Power+
// DamageType. FUN_00440e20 touches Defense+Resist+DamageType together
// (likely the physical-vs-magic mitigation selector).
public class DecompileDamageCandidates extends GhidraScript {
    @Override
    public void run() throws Exception {
        String[][] targets = {
            {"HP+Power+DamageType", "0042bb40"},
            {"BigAttackMult+Power+DamageType", "0042d720"},
            {"Defense+Resist+DamageType", "00440e20"},
        };
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_damage_candidates.c"));
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        for (String[] t : targets) {
            Address addr = toAddr(Long.parseLong(t[1], 16));
            Function f = getFunctionAt(addr);
            w.println("// ==== " + t[1] + "  role=" + t[0] + "  " + (f != null ? f.getName() : "NONE") + " ====");
            if (f == null) continue;
            DecompileResults res = decomp.decompileFunction(f, 90, monitor);
            if (res != null && res.decompileCompleted()) {
                w.println(res.getDecompiledFunction().getC());
            }
            else {
                w.println("// FAILED: " + (res != null ? res.getErrorMessage() : "null"));
            }
            w.println();
        }
        w.close();
        println("Wrote " + outDir + "steam_damage_candidates.c");
    }
}
