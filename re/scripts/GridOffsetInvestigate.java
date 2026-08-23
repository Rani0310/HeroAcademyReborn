import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.address.AddressSet;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.Instruction;
import ghidra.program.model.mem.Memory;
import ghidra.program.model.mem.MemoryBlock;
import ghidra.program.model.symbol.Reference;
import ghidra.program.model.symbol.ReferenceIterator;
import java.util.ArrayList;
import java.util.List;

public class GridOffsetInvestigate extends GhidraScript {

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
            float v = Float.intBitsToFloat(bits);
            println(label + " @ " + a + " = " + v);
        } catch (Exception e) {
            println(label + " @ " + Long.toHexString(addr) + " ERROR: " + e.getMessage());
        }
    }

    void findStringAndXrefs(String needle) throws Exception {
        println("---- searching for string literal: \"" + needle + "\" ----");
        byte[] pattern = (needle + "\0").getBytes("US-ASCII");
        Memory mem = currentProgram.getMemory();
        List<Address> hits = new ArrayList<>();
        for (MemoryBlock block : mem.getBlocks()) {
            if (!block.isInitialized()) continue;
            Address start = block.getStart();
            Address found = mem.findBytes(start, block.getEnd(), pattern, null, true, monitor);
            while (found != null) {
                hits.add(found);
                try {
                    found = mem.findBytes(found.add(1), block.getEnd(), pattern, null, true, monitor);
                } catch (Exception e) {
                    break;
                }
            }
        }
        println("found " + hits.size() + " occurrence(s)");
        for (Address strAddr : hits) {
            println("  string at " + strAddr);
            Reference[] refs = getReferencesTo(strAddr);
            for (Reference r : refs) {
                Address from = r.getFromAddress();
                Function f = getFunctionContaining(from);
                println("    xref from " + from + " in function " + (f != null ? f.getName() + " @ " + f.getEntryPoint() : "UNKNOWN"));
                if (f != null) {
                    DecompileResults res = decomp.decompileFunction(f, 30, monitor);
                    if (res != null && res.decompileCompleted()) {
                        println(res.getDecompiledFunction().getC());
                    }
                }
            }
        }
    }

    @Override
    public void run() throws Exception {
        decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        println("############ FUN_00454840 (suspected tile-size accessor) ############");
        decompileAt("FUN_00454840", 0x00454840L);

        println("############ FUN_00454040 (suspected y-correction value) ############");
        decompileAt("FUN_00454040", 0x00454040L);

        println("############ FUN_0043d4b0 (getPosition, vtable slot 0x1c) ############");
        decompileAt("FUN_0043d4b0", 0x0043d4b0L);

        println("############ FUN_0043d4f0 (getContentSize-ish, vtable slot 0x20) ############");
        decompileAt("FUN_0043d4f0", 0x0043d4f0L);

        println("############ float constants referenced by FUN_00452880 ############");
        dumpFloat("_DAT_0052c254 (default-y fallback)", 0x0052c254L);
        dumpFloat("_DAT_0052c130 (x/y multiplier)", 0x0052c130L);

        findStringAndXrefs("gridOffsetX");
        findStringAndXrefs("gridOffsetY");
    }
}
