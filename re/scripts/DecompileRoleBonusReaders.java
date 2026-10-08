import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import ghidra.program.model.symbol.Reference;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.util.LinkedHashSet;
import java.util.Set;

// RoleBonus (EntityTypeInfo + 0x154) is read as a float in exactly two
// places in the whole binary (see steam_rolebonus_xrefs.txt):
//   0044823b  FUN_00447cd0  FLD float ptr [EAX + 0x154]
//   0044e173  FUN_0044e160  FLD float ptr [EAX + 0x154]
// Decompiles both, plus every function that calls them, to settle whether
// either one is on the heal/damage magnitude path or is only AI scoring.
public class DecompileRoleBonusReaders extends GhidraScript {
    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_rolebonus_readers.c"));
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        String[] roots = {"00447cd0", "0044e160"};
        Set<String> all = new LinkedHashSet<>();
        for (String r : roots) {
            all.add(r);
            Function f = getFunctionAt(toAddr(Long.parseLong(r, 16)));
            if (f == null) continue;
            for (Reference ref : getReferencesTo(f.getEntryPoint())) {
                Function c = getFunctionContaining(ref.getFromAddress());
                if (c != null) all.add(c.getEntryPoint().toString().replaceFirst("^0+", ""));
            }
        }
        for (String a : all) {
            Address addr = toAddr(Long.parseLong(a, 16));
            Function f = getFunctionAt(addr);
            w.println("// ==== " + a + "  " + (f != null ? f.getName() : "NONE") + " ====");
            if (f == null) { w.println("// no function"); continue; }
            DecompileResults res = decomp.decompileFunction(f, 180, monitor);
            if (res != null && res.decompileCompleted()) w.println(res.getDecompiledFunction().getC());
            else w.println("// FAILED");
            w.println();
        }
        w.close();
        println("Wrote steam_rolebonus_readers.c for " + all.size() + " functions");
    }
}
