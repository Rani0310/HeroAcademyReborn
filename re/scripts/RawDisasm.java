import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Instruction;
import ghidra.program.model.listing.InstructionIterator;
import ghidra.program.model.listing.Function;

public class RawDisasm extends GhidraScript {
    @Override
    public void run() throws Exception {
        String[] addrs = { "004775c0", "00477c90", "0045c810", "00482b20" };
        for (String a : addrs) {
            Address start = toAddr(Long.parseLong(a, 16));
            Function f = getFunctionAt(start);
            println("=== " + a + "  " + (f != null ? f.getName() : "NO FUNCTION") +
                "  body=" + (f != null ? f.getBody() : "?") + " ===");
            Address end = start.add(120);
            InstructionIterator it = currentProgram.getListing().getInstructions(start, true);
            int count = 0;
            while (it.hasNext() && count < 30) {
                Instruction ins = it.next();
                if (ins.getAddress().compareTo(end) > 0) break;
                println("  " + ins.getAddress() + "  " + ins);
                count++;
            }
        }
    }
}
