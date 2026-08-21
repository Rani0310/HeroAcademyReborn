import ghidra.app.script.GhidraScript;
import ghidra.program.model.mem.MemoryBlock;
import ghidra.program.model.listing.Function;
import ghidra.program.model.address.Address;

public class CheckBlocks extends GhidraScript {
    @Override
    public void run() throws Exception {
        for (MemoryBlock b : currentProgram.getMemory().getBlocks()) {
            println(b.getName() + "\t" + b.getStart() + "-" + b.getEnd() + "\texec=" + b.isExecute());
        }
        println("=== was a function already defined at 004775c0 before I forced one? ===");
        Address a = toAddr(0x004775c0L);
        Function f = getFunctionContaining(a);
        println("function containing 004775c0: " + (f != null ? f.getEntryPoint() + " " + f.getName() : "none"));

        println("=== raw bytes around 005211d0 (the vtable[-1] slot found for GameBoard) ===");
        for (int i = -8; i <= 40; i += 4) {
            Address slot = toAddr(0x005211d0L + i);
            try {
                int val = getInt(slot);
                println(slot + "\t" + String.format("%08x", val));
            } catch (Exception e) {
                println(slot + "\t<unreadable>");
            }
        }
    }
}
