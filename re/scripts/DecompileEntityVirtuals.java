import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// Every Entity vtable slot (re/findings/steam_vtables.txt) not yet
// individually decompiled elsewhere - the "virtual = presentation dispatch"
// pattern (re/README.md) says the IdleWeak/IdleFull picker, if it exists as
// a per-state update, is most likely one of these rather than in the
// giant per-frame FUN_0042d720 (already fully checked, no hits) or any
// direct caller of the FUN_00449220 AnimType-setter (also already checked,
// 14 functions, no hits).
public class DecompileEntityVirtuals extends GhidraScript {
    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        String[] addrs = {
            "004516a0", "00443470", "004e1460", "0043d420", "0043d3e0",
            "0043d480", "0043d4a0", "0043d4b0", "0043d4f0", "004434f0",
            "00443540", "00451690", "00443790", "00443ae0", "00443c00",
            "00443c60", "00443210"
        };
        PrintWriter wc = new PrintWriter(new FileWriter(outDir + "steam_entity_virtuals_decompiled.c"));
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);
        for (String a : addrs) {
            Address addr = toAddr(Long.parseLong(a, 16));
            Function f = getFunctionAt(addr);
            wc.println("// ================= " + addr + " " + (f != null ? f.getName() : "NOT A FUNCTION") + " =================");
            if (f == null) { wc.println(); continue; }
            DecompileResults res = decomp.decompileFunction(f, 60, monitor);
            if (res != null && res.decompileCompleted()) {
                wc.println(res.getDecompiledFunction().getC());
            } else {
                wc.println("// decompile failed");
            }
            wc.println();
        }
        wc.close();
        println("Wrote " + outDir + "steam_entity_virtuals_decompiled.c");
    }
}
