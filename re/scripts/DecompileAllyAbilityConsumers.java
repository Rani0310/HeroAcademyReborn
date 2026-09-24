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

// Follow-up to DecompileAllyAbility.java: decompiles (C + annotated raw
// disasm, for the x87 blind spot) the functions that read the
// AllyAbilityInfo* at EntityTypeInfo+0x200 and/or test CantTeleportWith
// (bit 0 of EntityTypeInfo+0x199), plus the parse helpers they lean on,
// and lists each one's callers so the swap can be traced up to the action
// dispatcher. The 15KB FUN_0042d720 is written to its own file.
public class DecompileAllyAbilityConsumers extends GhidraScript {

    private DecompInterface decomp;

    private String tryReadAsciiString(Address addr) {
        try {
            Memory mem = currentProgram.getMemory();
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 64; i++) {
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

    private Function functionAt(String hex) {
        Address addr = toAddr(Long.parseLong(hex, 16));
        Function f = getFunctionAt(addr);
        if (f == null) {
            try {
                disassemble(addr);
                f = createFunction(addr, null);
            }
            catch (Exception e) {
                // leave null
            }
        }
        return f;
    }

    private void dump(PrintWriter w, String hex, boolean withDisasm) {
        Function f = functionAt(hex);
        if (f == null) {
            w.println("(no function at " + hex + ")");
            return;
        }
        w.println("================= " + f.getEntryPoint() + " " + f.getName()
            + " size=" + f.getBody().getNumAddresses() + " =================");
        w.println("callers:");
        ReferenceIterator refs = currentProgram.getReferenceManager().getReferencesTo(f.getEntryPoint());
        while (refs.hasNext()) {
            Reference r = refs.next();
            Function c = getFunctionContaining(r.getFromAddress());
            w.println("  " + r.getFromAddress() + " " + r.getReferenceType() + "  "
                + (c != null ? c.getEntryPoint() + " " + c.getName() + " size=" + c.getBody().getNumAddresses() : "(none)"));
        }
        DecompileResults res = decomp.decompileFunction(f, 120, monitor);
        if (res != null && res.decompileCompleted()) {
            w.println(res.getDecompiledFunction().getC());
        }
        else {
            w.println("(decompile failed)");
        }
        if (withDisasm) {
            w.println("---- raw disasm ----");
            InstructionIterator it = currentProgram.getListing().getInstructions(f.getBody(), true);
            while (it.hasNext()) {
                Instruction ins = it.next();
                StringBuilder line = new StringBuilder();
                line.append(ins.getAddress()).append("  ").append(ins.toString());
                for (int op = 0; op < ins.getNumOperands(); op++) {
                    for (Object o : ins.getOpObjects(op)) {
                        if (!(o instanceof Scalar)) continue;
                        long val = ((Scalar) o).getUnsignedValue();
                        if (val <= 0x10000) continue;
                        try {
                            String s = tryReadAsciiString(toAddr(val));
                            if (s != null) line.append("   ; \"").append(s).append("\"");
                        }
                        catch (Exception ex) {
                            // not an address
                        }
                    }
                }
                w.println(line);
            }
        }
        w.println();
    }

    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_ally_ability_consumers.c"));
        // Parse helpers used by the AllyAbility parser.
        dump(w, "0041d130", true);
        dump(w, "0041d090", false);
        // Readers of EntityTypeInfo+0x200 that also test CantTeleportWith.
        dump(w, "00445570", true);
        dump(w, "004486a0", true);
        // Other +0x200 readers.
        dump(w, "0043f210", true);
        dump(w, "0043e260", false);
        // Variable-mask +0x199 testers (source + target pair checks).
        dump(w, "0043fae0", true);
        dump(w, "00440010", true);
        w.close();

        PrintWriter big = new PrintWriter(new FileWriter(outDir + "steam_ally_ability_big_0042d720.c"));
        dump(big, "0042d720", false);
        big.close();
        println("Wrote steam_ally_ability_consumers.c + steam_ally_ability_big_0042d720.c");
    }
}
