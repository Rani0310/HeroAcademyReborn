import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import ghidra.program.model.mem.Memory;
import ghidra.program.model.symbol.Reference;

public class GridOffsetInvestigate3 extends GhidraScript {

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

    void dumpFloat(String label, long addr) {
        try {
            Address a = toAddr(addr);
            int bits = currentProgram.getMemory().getInt(a);
            println(label + " @ " + a + " = " + Float.intBitsToFloat(bits));
        } catch (Exception e) {
            println(label + " @ " + Long.toHexString(addr) + " ERROR: " + e.getMessage());
        }
    }

    @Override
    public void run() throws Exception {
        decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        dumpFloat("_DAT_0052c1d8 (rowStep candidate)", 0x0052c1d8L);

        println("############ Callers of FUN_00491320 (ProtoGameBoard ctor) ############");
        Address ctorAddr = toAddr(0x00491320L);
        Reference[] refs = getReferencesTo(ctorAddr);
        for (Reference r : refs) {
            Address from = r.getFromAddress();
            Function f = getFunctionContaining(from);
            println("  caller from " + from + " in " + (f != null ? f.getName() + " @ " + f.getEntryPoint() : "UNKNOWN"));
        }

        println("############ Raw-scan for pointers to GameBoard vtable start (005211d4) - finds GameBoard's own constructor(s) ############");
        Memory mem = currentProgram.getMemory();
        Address vtableStart = toAddr(0x005211d4L);
        byte[] pattern = new byte[4];
        long v = 0x005211d4L;
        pattern[0] = (byte) (v & 0xff);
        pattern[1] = (byte) ((v >> 8) & 0xff);
        pattern[2] = (byte) ((v >> 16) & 0xff);
        pattern[3] = (byte) ((v >> 24) & 0xff);
        Address found = mem.findBytes(mem.getMinAddress(), pattern, null, true, monitor);
        int hits = 0;
        while (found != null && hits < 40) {
            println("  pointer-to-vtable at " + found);
            hits++;
            try {
                found = mem.findBytes(found.add(1), pattern, null, true, monitor);
            } catch (Exception e) { break; }
        }
        println("total raw pointer hits: " + hits);

        println("############ Decompiling functions containing those pointer writes ############");
        // Re-scan and this time find the containing function/instruction for each hit.
        found = mem.findBytes(mem.getMinAddress(), pattern, null, true, monitor);
        java.util.Set<Long> doneFuncs = new java.util.HashSet<>();
        while (found != null) {
            ghidra.program.model.listing.Instruction instr = currentProgram.getListing().getInstructionContaining(found);
            if (instr != null) {
                Function f = getFunctionContaining(instr.getAddress());
                if (f != null && !doneFuncs.contains(f.getEntryPoint().getOffset())) {
                    doneFuncs.add(f.getEntryPoint().getOffset());
                    decompileAt("GameBoard ctor/user candidate", f.getEntryPoint().getOffset());
                }
            }
            try {
                found = mem.findBytes(found.add(1), pattern, null, true, monitor);
            } catch (Exception e) { break; }
        }
    }
}
