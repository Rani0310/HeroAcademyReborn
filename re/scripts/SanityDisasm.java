import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Instruction;
import ghidra.program.model.listing.InstructionIterator;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.FunctionIterator;
import ghidra.program.model.symbol.SymbolTable;
import ghidra.program.model.symbol.Symbol;
import ghidra.program.model.symbol.SymbolIterator;

public class SanityDisasm extends GhidraScript {
    @Override
    public void run() throws Exception {
        println("entry point: " + currentProgram.getImageBase());
        Address entry = currentProgram.getSymbolTable().getExternalEntryPointIterator().next();
        println("external entry: " + entry);

        println("=== disasm at actual entry point ===");
        InstructionIterator it = currentProgram.getListing().getInstructions(entry, true);
        int c = 0;
        while (it.hasNext() && c < 20) {
            Instruction ins = it.next();
            println("  " + ins.getAddress() + "  " + ins);
            c++;
        }

        println("=== total function count from original full analysis ===");
        FunctionIterator fit = currentProgram.getFunctionManager().getFunctions(true);
        int total = 0;
        while (fit.hasNext()) { fit.next(); total++; }
        println("total=" + total);

        println("=== sample of named (non-FUN_) functions ===");
        fit = currentProgram.getFunctionManager().getFunctions(true);
        int shown = 0;
        while (fit.hasNext() && shown < 15) {
            Function f = fit.next();
            if (!f.getName().startsWith("FUN_")) {
                println("  " + f.getEntryPoint() + "  " + f.getName());
                shown++;
            }
        }

        println("=== is 004775c0 close to any *named* function (sanity distance check) ===");
        Address target = toAddr(0x004775c0L);
        Function containing = getFunctionContaining(target);
        println("containing: " + (containing != null ? containing.getName() : "none"));
    }
}
