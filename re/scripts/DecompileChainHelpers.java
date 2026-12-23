import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.Instruction;
import ghidra.program.model.listing.InstructionIterator;
import ghidra.program.model.mem.Memory;
import ghidra.program.model.scalar.Scalar;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// The pieces the chain-lightning gather (FUN_0044eb30) and its next-hop
// comparator (FUN_0044f0e0) lean on: the board's radius gather
// FUN_00453320 (GameBoard vtable+0x68 - its loop order breaks exact ties,
// and its flag is AttackInfo+0x52 AOEUsesGridDistance), the per-tile
// callback it calls through vtable+0x54, and the small predicates
// FUN_0044bb70 / FUN_0044e840 / FUN_0044f3e0 / FUN_0044dfb0, plus the
// record initialiser constant _DAT_005908d4.
public class DecompileChainHelpers extends GhidraScript {

    private DecompInterface decomp;

    private String tryReadAsciiString(Address addr) {
        try {
            Memory mem = currentProgram.getMemory();
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 80; i++) {
                byte b = mem.getByte(addr.add(i));
                if (b == 0) return sb.length() >= 3 ? sb.toString() : null;
                if (b < 0x20 || b > 0x7e) return null;
                sb.append((char) b);
            }
            return null;
        }
        catch (Exception e) {
            return null;
        }
    }

    private void dump(PrintWriter w, long addr) {
        Address a = toAddr(addr);
        Function f = getFunctionAt(a);
        if (f == null) {
            try {
                disassemble(a);
                f = createFunction(a, null);
            }
            catch (Exception e) {
                // leave null
            }
        }
        if (f == null) {
            w.println("(no function at " + a + ")");
            return;
        }
        w.println("================= " + f.getEntryPoint() + " " + f.getName()
            + " size=" + f.getBody().getNumAddresses() + " =================");
        DecompileResults res = decomp.decompileFunction(f, 120, monitor);
        if (res != null && res.decompileCompleted()) {
            w.println(res.getDecompiledFunction().getC());
        }
        else {
            w.println("(decompile failed)");
        }
        w.println("---- raw disasm ----");
        Memory mem = currentProgram.getMemory();
        InstructionIterator it = currentProgram.getListing().getInstructions(f.getBody(), true);
        while (it.hasNext()) {
            Instruction ins = it.next();
            String text = ins.toString();
            StringBuilder line = new StringBuilder();
            line.append(ins.getAddress()).append("  ").append(text);
            for (int op = 0; op < ins.getNumOperands(); op++) {
                for (Object o : ins.getOpObjects(op)) {
                    if (!(o instanceof Scalar)) continue;
                    long val = ((Scalar) o).getUnsignedValue();
                    if (val <= 0x10000) continue;
                    try {
                        Address sa = toAddr(val);
                        String s = tryReadAsciiString(sa);
                        if (s != null) {
                            line.append("   ; \"").append(s).append("\"");
                        }
                        else if (text.startsWith("F")) {
                            line.append("   ; f32=").append(Float.intBitsToFloat(mem.getInt(sa)))
                                .append(" f64=").append(Double.longBitsToDouble(mem.getLong(sa)));
                        }
                    }
                    catch (Exception ex) {
                        // not an address
                    }
                }
            }
            w.println(line);
        }
        w.println();
    }

    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        decomp = new DecompInterface();
        decomp.openProgram(currentProgram);
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_chain_helpers.c"));
        long[] fns = {
            0x00453320L, // GameBoard vtable+0x68: radius gather
            0x00453200L, // vtable+0x54: per-tile "valid candidate" callback
            0x0044bb70L, // FUN_0044bb70(entity, 7) - chain stop check
            0x0044e840L, // AttackableByAll companion check in the comparator
            0x0044f3e0L, // heal-chain tail pop
            0x0044dfb0L, // HP ratio? (heal-mode preference)
            0x0048dba0L, // AttackInfo constructor - chainSplitCount's default
        };
        for (long f : fns) dump(w, f);
        Memory mem = currentProgram.getMemory();
        for (long c : new long[] { 0x005908d4L, 0x0052c140L }) {
            Address a = toAddr(c);
            w.println(String.format("%08x  asInt=%d  asFloat32=%s  asDouble64=%s", c,
                mem.getInt(a), Float.intBitsToFloat(mem.getInt(a)),
                Double.longBitsToDouble(mem.getLong(a))));
        }
        w.close();
        println("Wrote steam_chain_helpers.c");
    }
}
