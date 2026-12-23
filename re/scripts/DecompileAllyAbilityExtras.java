import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.address.AddressSetView;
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
import java.nio.charset.StandardCharsets;
import java.util.*;

// Last pass on the ninja's TeleportSwap: (1) the <ConsumeType> string ->
// enum parser, to read which buffs FUN_004486a0's closing
// FUN_0044e890(0,0) call burns (it consumes enum values 1/7/8/9); (2) the
// effect helpers FUN_00432250 / FUN_00434ff0 the swap visual (case 9 of
// FUN_0042d720) spawns through, with their string operands; (3) the float
// constants that visual's cocos2d actions are timed with.
public class DecompileAllyAbilityExtras extends GhidraScript {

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

    private void dump(PrintWriter w, Function f, boolean withDisasm) {
        w.println("================= " + f.getEntryPoint() + " " + f.getName()
            + " size=" + f.getBody().getNumAddresses() + " =================");
        DecompileResults res = decomp.decompileFunction(f, 120, monitor);
        if (res != null && res.decompileCompleted()) {
            w.println(res.getDecompiledFunction().getC());
        }
        else {
            w.println("(decompile failed)");
        }
        if (!withDisasm) return;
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
        w.println();
    }

    private Address findStringStart(String s) throws Exception {
        AddressSetView all = currentProgram.getMemory().getLoadedAndInitializedAddressSet();
        byte[] body = s.getBytes(StandardCharsets.US_ASCII);
        byte[] pat = new byte[body.length + 1];
        System.arraycopy(body, 0, pat, 0, body.length);
        Memory mem = currentProgram.getMemory();
        Address cur = all.getMinAddress();
        while (cur != null) {
            Address hit = mem.findBytes(cur, all.getMaxAddress(), pat, null, true, monitor);
            if (hit == null) return null;
            byte prev;
            try {
                prev = mem.getByte(hit.subtract(1));
            }
            catch (Exception e) {
                prev = 0;
            }
            if (prev == 0) return hit;
            cur = hit.add(1);
        }
        return null;
    }

    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        decomp = new DecompInterface();
        decomp.openProgram(currentProgram);
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_ally_ability_extras.c"));

        w.println("######## 1. ConsumeType enum parser ########");
        Set<Function> parsers = new LinkedHashSet<>();
        for (String s : new String[] { "PowerUsingAction", "ActionOrMoveOrDamage", "EndOfEnemyTurn" }) {
            Address a = findStringStart(s);
            w.println("\"" + s + "\" @" + a);
            if (a == null) continue;
            ReferenceIterator refs = currentProgram.getReferenceManager().getReferencesTo(a);
            while (refs.hasNext()) {
                Function c = getFunctionContaining(refs.next().getFromAddress());
                if (c != null) parsers.add(c);
            }
        }
        // Raw disasm too: the decompiler drops the register-passed tag
        // names, so the value each ConsumeType string maps to can only be
        // read off the MOV EDX,<string> preceding each comparison.
        for (Function f : parsers) dump(w, f, true);

        w.println("######## 2. Effect helpers ########");
        for (String hex : new String[] { "00432250", "00434ff0" }) {
            Function f = functionAt(hex);
            if (f != null) dump(w, f, true);
        }

        w.println("######## 3. Timing constants ########");
        long[] addrs = {
            0x0052c284L, 0x00519e90L, 0x0051f070L, 0x0052c668L, 0x0052c540L,
            0x0052c130L, 0x0052c640L, 0x0052c268L, 0x0052c680L, 0x0052c158L,
            0x00519e40L, 0x0052c1c8L, 0x0051f190L, 0x00519ebcL,
            // NinjaSmoke puff: target scale, ease rate, delay before fade.
            0x0052c288L, 0x0052c12cL, 0x00519e50L
        };
        Memory mem = currentProgram.getMemory();
        for (long addr : addrs) {
            Address a = toAddr(addr);
            int bits32 = mem.getInt(a);
            long bits64 = mem.getLong(a);
            w.println(String.format("%08x  asFloat32=%s  asDouble64=%s", addr,
                Float.intBitsToFloat(bits32), Double.longBitsToDouble(bits64)));
        }
        w.close();
        println("Wrote steam_ally_ability_extras.c");
    }
}
