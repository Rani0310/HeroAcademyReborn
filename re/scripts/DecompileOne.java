import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;

public class DecompileOne extends GhidraScript {
    @Override
    public void run() throws Exception {
        String[] addrs = { "00429e40" };
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);
        for (String a : addrs) {
            Address addr = toAddr(Long.parseLong(a, 16));
            Function f = getFunctionAt(addr);
            if (f == null) {
                try {
                    disassemble(addr);
                    f = createFunction(addr, null);
                }
                catch (Exception e) {
                }
            }
            println("=== " + addr + " " + (f != null ? f.getName() : "NONE") + " ===");
            if (f == null) continue;
            DecompileResults res = decomp.decompileFunction(f, 30, monitor);
            if (res != null && res.decompileCompleted()) {
                println(res.getDecompiledFunction().getC());
            }
        }
    }
}
