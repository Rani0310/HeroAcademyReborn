import ghidra.app.script.GhidraScript;
import ghidra.program.model.symbol.Symbol;
import ghidra.program.model.symbol.SymbolIterator;
import ghidra.program.model.symbol.SymbolTable;
import ghidra.program.model.mem.MemoryBlock;

public class DiagExternals extends GhidraScript {
    @Override
    public void run() throws Exception {
        SymbolTable st = currentProgram.getSymbolTable();

        println("=== memory blocks ===");
        for (MemoryBlock b : currentProgram.getMemory().getBlocks()) {
            println(b.getName() + "\t" + b.getStart() + "-" + b.getEnd() + "\texternal=" + b.isExternalBlock());
        }

        println("=== symbols containing 'type_info' (any case, any namespace), first 40 ===");
        SymbolIterator it = st.getSymbolIterator();
        int count = 0;
        while (it.hasNext() && count < 40) {
            Symbol s = it.next();
            String n = s.getName();
            if (n.toLowerCase().contains("type_info") || n.toLowerCase().contains("typeinfo")) {
                println(s.getAddress() + "\t" + s.getName(true) + "\texternal=" + s.isExternal());
                count++;
            }
        }
        println("TOTAL_MATCHES_SHOWN=" + count);

        println("=== external symbols total count, and first 20 ===");
        SymbolIterator extIt = st.getExternalSymbols();
        int extCount = 0;
        while (extIt.hasNext()) {
            Symbol s = extIt.next();
            if (extCount < 20) {
                println("EXT\t" + s.getAddress() + "\t" + s.getName(true));
            }
            extCount++;
        }
        println("TOTAL_EXTERNAL_SYMBOLS=" + extCount);
    }
}
