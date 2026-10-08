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

// Raw, annotated disassembly of FUN_0042d720 (the action-visuals player -
// case 9 is the AllyAbility/TeleportSwap visual) so the delays its cocos2d
// action chains are built from can be read off the FLD/FSTP sequences the
// decompiler loses (see [[x87-decompiler-blindspot]] in the notes). Float
// constants referenced by an FLD are printed inline as float32 and double.
public class DisasmAllyAbilityVisual extends GhidraScript {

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

    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_action_visuals_0042d720.asm"));
        Function f = getFunctionAt(toAddr(0x0042d720L));
        Memory mem = currentProgram.getMemory();
        InstructionIterator it = currentProgram.getListing().getInstructions(f.getBody(), true);
        while (it.hasNext()) {
            Instruction ins = it.next();
            StringBuilder line = new StringBuilder();
            line.append(ins.getAddress()).append("  ").append(ins.toString());
            String text = ins.toString();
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
                        else if (text.startsWith("FLD") || text.startsWith("FMUL")
                            || text.startsWith("FADD") || text.startsWith("FSUB")
                            || text.startsWith("FCOM") || text.startsWith("FDIV")) {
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
        w.close();
        println("Wrote steam_action_visuals_0042d720.asm");
    }
}
