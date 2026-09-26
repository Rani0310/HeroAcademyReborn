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
import java.util.LinkedHashSet;
import java.util.Set;

// The chain-lightning hop list: the attack resolver FUN_004460d0 calls
// FUN_0044eb30(&out, primaryTarget, attackerIndex, chainJumps) whenever
// chainRadius and chainJumps are both >= 1 (and chainHealOnly isn't set),
// then attacks every entity in the 0x14-byte records it returns. This
// dumps FUN_0044eb30 and every function it calls directly (decompiled +
// annotated raw disasm - the ordering rule may well be float math the
// decompiler drops), so the next-hop choice can be read exactly.
public class DecompileChainGather extends GhidraScript {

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

    private void dump(PrintWriter w, Function f) {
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

    /** Direct CALL targets inside `f`, in order of first appearance. */
    private Set<Function> callees(Function f) {
        Set<Function> out = new LinkedHashSet<>();
        InstructionIterator it = currentProgram.getListing().getInstructions(f.getBody(), true);
        while (it.hasNext()) {
            Instruction ins = it.next();
            if (!ins.getFlowType().isCall()) continue;
            for (Address a : ins.getFlows()) {
                Function c = getFunctionAt(a);
                if (c == null) c = functionAt(a.getOffset());
                if (c != null && !c.isThunk() && c.getBody().getNumAddresses() < 4000) out.add(c);
            }
        }
        return out;
    }

    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_chain_gather.c"));
        Function gather = functionAt(0x0044eb30L);
        if (gather == null) {
            w.println("(no function at 0044eb30)");
            w.close();
            return;
        }
        dump(w, gather);
        w.println("######## direct callees of FUN_0044eb30 ########");
        for (Function c : callees(gather)) {
            if (c.equals(gather)) continue;
            dump(w, c);
        }
        w.close();
        println("Wrote steam_chain_gather.c");
    }
}
