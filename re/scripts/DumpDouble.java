import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;

public class DumpDouble extends GhidraScript {
    void dumpBoth(String label, long addr) throws Exception {
        Address a = toAddr(addr);
        int bits32 = currentProgram.getMemory().getInt(a);
        long bits64 = currentProgram.getMemory().getLong(a);
        println(label + " @ " + a
            + "  asFloat32=" + Float.intBitsToFloat(bits32)
            + "  asDouble64=" + Double.longBitsToDouble(bits64));
    }

    @Override
    public void run() throws Exception {
        dumpBoth("_DAT_0052c1d8", 0x0052c1d8L);
        dumpBoth("_DAT_0052c130", 0x0052c130L);
        dumpBoth("_DAT_0052c254", 0x0052c254L);
    }
}
