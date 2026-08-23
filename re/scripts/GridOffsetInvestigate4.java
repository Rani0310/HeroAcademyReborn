import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import ghidra.program.model.symbol.Reference;

public class GridOffsetInvestigate4 extends GhidraScript {

    DecompInterface decomp;

    void decompileAt(String label, long addr) throws Exception {
        Address a = toAddr(addr);
        Function f = getFunctionAt(a);
        if (f == null) {
            try {
                disassemble(a);
                f = createFunction(a, null);
            } catch (Exception e) {}
        }
        println("=== " + label + " @ " + a + " -> " + (f != null ? f.getName() : "NO FUNCTION") + " ===");
        if (f == null) return;
        DecompileResults res = decomp.decompileFunction(f, 30, monitor);
        if (res != null && res.decompileCompleted()) {
            println(res.getDecompiledFunction().getC());
        } else {
            println("(decompile failed)");
        }
    }

    void printCallers(String label, long addr) {
        println("---- callers of " + label + " @ " + Long.toHexString(addr) + " ----");
        Address a = toAddr(addr);
        Reference[] refs = getReferencesTo(a);
        for (Reference r : refs) {
            Address from = r.getFromAddress();
            Function f = getFunctionContaining(from);
            println("  from " + from + " in " + (f != null ? f.getName() + " @ " + f.getEntryPoint() : "UNKNOWN"));
        }
    }

    @Override
    public void run() throws Exception {
        decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        printCallers("FUN_00491a90 (puzzle <board> branch parser)", 0x00491a90L);
        printCallers("FUN_0043d4b0 (GameBoard::getPosition)", 0x0043d4b0L);
        printCallers("FUN_00452880 (tile->world position)", 0x00452880L);
    }
}
