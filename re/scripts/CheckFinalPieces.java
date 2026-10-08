import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

public class CheckFinalPieces extends GhidraScript {
    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_final_pieces.txt"));

        Address constAddr = toAddr(0x0052c1a8L);
        int bits = currentProgram.getMemory().getInt(constAddr);
        w.println("_DAT_0052c1a8 (float) = " + Float.intBitsToFloat(bits));

        Address constAddr2 = toAddr(0x0052c158L);
        int bits2 = currentProgram.getMemory().getInt(constAddr2);
        w.println("_DAT_0052c158 (float, seen in ctors as a sentinel) = " + Float.intBitsToFloat(bits2));

        w.println();
        w.println("// ==== FUN_004490e0 (final apply call, HP mutation candidate) ====");
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);
        Address addr = toAddr(0x004490e0L);
        Function f = getFunctionAt(addr);
        if (f != null) {
            DecompileResults res = decomp.decompileFunction(f, 60, monitor);
            if (res != null && res.decompileCompleted()) {
                w.println(res.getDecompiledFunction().getC());
            }
            else {
                w.println("// FAILED: " + (res != null ? res.getErrorMessage() : "null"));
            }
        }
        else {
            w.println("// no function at that address");
        }

        w.close();
        println("Wrote " + outDir + "steam_final_pieces.txt");
    }
}
