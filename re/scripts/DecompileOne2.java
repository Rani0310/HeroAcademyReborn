import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import ghidra.program.model.symbol.Reference;

public class DecompileOne2 extends GhidraScript {
    DecompInterface decomp;

    void decompileAt(String label, long addrL) throws Exception {
        Address addr = toAddr(addrL);
        Function f = getFunctionAt(addr);
        if (f == null) {
            try { disassemble(addr); f = createFunction(addr, null); } catch (Exception e) {}
        }
        println("=== " + label + " @ " + addr + " -> " + (f != null ? f.getName() : "NONE") + " ===");
        if (f == null) return;
        DecompileResults res = decomp.decompileFunction(f, 30, monitor);
        if (res != null && res.decompileCompleted()) {
            println(res.getDecompiledFunction().getC());
        } else {
            println("(decompile failed)");
        }
    }

    @Override
    public void run() throws Exception {
        decomp = new DecompInterface();
        decomp.openProgram(currentProgram);
        decompileAt("FUN_004aa620", 0x004aa620L);

        println("---- callers of FUN_004aa620 ----");
        Reference[] refs = getReferencesTo(toAddr(0x004aa620L));
        for (Reference r : refs) {
            Address from = r.getFromAddress();
            Function f = getFunctionContaining(from);
            println("  from " + from + " in " + (f != null ? f.getName() + " @ " + f.getEntryPoint() : "UNKNOWN"));
        }
    }
}
