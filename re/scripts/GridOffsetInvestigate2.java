import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.FunctionIterator;
import ghidra.program.model.symbol.Reference;

public class GridOffsetInvestigate2 extends GhidraScript {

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

    @Override
    public void run() throws Exception {
        decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        Address loaderAddr = toAddr(0x004914c0L);
        Function loader = getFunctionAt(loaderAddr);
        println("############ Callers of FUN_004914c0 (ProtoGameBoard XML loader) ############");
        Reference[] refs = getReferencesTo(loaderAddr);
        for (Reference r : refs) {
            Address from = r.getFromAddress();
            Function f = getFunctionContaining(from);
            println("caller from " + from + " in " + (f != null ? f.getName() + " @ " + f.getEntryPoint() : "UNKNOWN"));
        }

        println("############ Scanning ALL functions for reads of offset 0x38 and 0x3c together (ProtoGameBoard.gridOffset consumer) ############");
        FunctionIterator it = currentProgram.getFunctionManager().getFunctions(true);
        int count = 0;
        for (Function f : it) {
            count++;
        }
        println("total functions: " + count);

        it = currentProgram.getFunctionManager().getFunctions(true);
        int checked = 0;
        for (Function f : it) {
            checked++;
            if (checked % 500 == 0) println("...checked " + checked);
            DecompileResults res = decomp.decompileFunction(f, 15, monitor);
            if (res == null || !res.decompileCompleted()) continue;
            String c = res.getDecompiledFunction().getC();
            if (c.contains("+ 0x38)") && c.contains("+ 0x3c)") && !c.contains("(**(code")) {
                println("### CANDIDATE: " + f.getName() + " @ " + f.getEntryPoint() + " ###");
                println(c);
            }
        }
        println("done scanning");
    }
}
