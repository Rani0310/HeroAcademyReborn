import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.Instruction;
import ghidra.program.model.listing.InstructionIterator;
import ghidra.program.model.mem.Memory;
import ghidra.program.model.scalar.Scalar;
import ghidra.program.model.symbol.Reference;
import ghidra.program.model.symbol.ReferenceIterator;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// Chain lightning's hop-target choice (the wizard's chainRadius/chainJumps/
// chainFalloff at AttackInfo+0x2c/+0x30/+0x34). The unit-attack resolver
// FUN_004460d0 applies the per-hop falloff, so it (or something it calls)
// has to pick each next target. This dumps it whole (decompiled + annotated
// raw disasm, since the decompiler drops x87 math), plus the GameBoard
// vtable slots around the known AOE-gather (+0x68, FUN_00453320) and
// LOS-path (+0x6c, FUN_00453500) callbacks, in case the chain gather is a
// sibling slot.
public class DecompileChainTargeting extends GhidraScript {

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

    private Function functionAt(long addr) {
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
        return f;
    }

    private void dump(PrintWriter w, Function f, boolean withDisasm) {
        w.println("================= " + f.getEntryPoint() + " " + f.getName()
            + " size=" + f.getBody().getNumAddresses() + " =================");
        w.println("callers:");
        ReferenceIterator refs = currentProgram.getReferenceManager().getReferencesTo(f.getEntryPoint());
        int n = 0;
        while (refs.hasNext() && n < 20) {
            Reference r = refs.next();
            Function c = getFunctionContaining(r.getFromAddress());
            w.println("  " + r.getFromAddress() + "  "
                + (c != null ? c.getEntryPoint() + " " + c.getName() : "(none)"));
            n++;
        }
        DecompileResults res = decomp.decompileFunction(f, 240, monitor);
        if (res != null && res.decompileCompleted()) {
            w.println(res.getDecompiledFunction().getC());
        }
        else {
            w.println("(decompile failed)");
        }
        if (!withDisasm) return;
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
                        Address a = toAddr(val);
                        String s = tryReadAsciiString(a);
                        if (s != null) {
                            line.append("   ; \"").append(s).append("\"");
                        }
                        else if (text.startsWith("F")) {
                            line.append("   ; f32=").append(Float.intBitsToFloat(mem.getInt(a)))
                                .append(" f64=").append(Double.longBitsToDouble(mem.getLong(a)));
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

        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_attack_resolver_004460d0.c"));
        Function resolver = functionAt(0x004460d0L);
        if (resolver != null) dump(w, resolver, true);
        w.close();

        // GameBoard-family vtables that hold the AOE gather at +0x68.
        PrintWriter v = new PrintWriter(new FileWriter(outDir + "steam_gameboard_vtable_slots.txt"));
        long[] aoeSlots = { 0x0051f5ccL, 0x0052123cL, 0x00525a0cL, 0x005220b4L, 0x00525b14L };
        Memory mem = currentProgram.getMemory();
        for (long slot : aoeSlots) {
            long base = slot - 0x68;
            v.println("=== vtable @" + Long.toHexString(base) + " (AOE gather slot @" + Long.toHexString(slot) + ") ===");
            for (int off = 0x40; off <= 0xa0; off += 4) {
                long target = mem.getInt(toAddr(base + off)) & 0xffffffffL;
                Function f = getFunctionAt(toAddr(target));
                v.println(String.format("  +0x%02x -> %08x %s", off, target,
                    f != null ? f.getName() + " size=" + f.getBody().getNumAddresses() : ""));
            }
        }
        v.close();
        println("Wrote steam_attack_resolver_004460d0.c + steam_gameboard_vtable_slots.txt");
    }
}
