import ghidra.app.script.GhidraScript;
import ghidra.program.model.listing.Function;

// Quick sanity probe: confirm the currently-open program has FUN_0048f220
// and FUN_0048dd80 defined, and print basic program info, before running
// anything heavier.
public class ProbeProgram extends GhidraScript {
    @Override
    public void run() throws Exception {
        println("Program name: " + currentProgram.getName());
        println("Image base: " + currentProgram.getImageBase());
        Function f1 = getFunctionAt(toAddr(0x0048f220L));
        Function f2 = getFunctionAt(toAddr(0x0048dd80L));
        println("FUN_0048f220 = " + f1);
        println("FUN_0048dd80 = " + f2);
    }
}
