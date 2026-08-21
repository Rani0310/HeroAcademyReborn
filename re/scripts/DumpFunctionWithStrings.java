import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Instruction;
import ghidra.program.model.scalar.Scalar;
import ghidra.program.model.mem.Memory;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// Dumps a whole function's disassembly, and for any instruction operand
// that happens to be an address containing a short printable NUL-terminated
// ASCII string, appends it as a trailing comment. FUN_0048f220 is a linear
// else-if chain comparing an XML tag name against constant after constant
// and storing the parsed value at a fixed struct offset each time -- with
// strings annotated inline, the whole struct layout can be read straight
// off the listing instead of reconstructed window-by-window.
public class DumpFunctionWithStrings extends GhidraScript {

    private String tryReadAsciiString(Address addr) {
        try {
            Memory mem = currentProgram.getMemory();
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 64; i++) {
                byte b = mem.getByte(addr.add(i));
                if (b == 0) {
                    if (sb.length() >= 3) return sb.toString();
                    return null;
                }
                if (b < 0x20 || b > 0x7e) return null;
                sb.append((char) b);
            }
            return null;
        }
        catch (Exception e) {
            return null;
        }
    }

    private void dumpFunction(PrintWriter w, String label, String hexAddr, String hexEnd) throws Exception {
        Address start = toAddr(Long.parseLong(hexAddr, 16));
        Address end = toAddr(Long.parseLong(hexEnd, 16));
        w.println("==== " + label + " " + start + " .. " + end + " ====");
        Instruction ins = getInstructionAt(start);
        while (ins != null && ins.getAddress().compareTo(end) <= 0) {
            StringBuilder line = new StringBuilder();
            line.append(ins.getAddress()).append("  ").append(ins.toString());
            int n = ins.getNumOperands();
            for (int op = 0; op < n; op++) {
                Object[] objs = ins.getOpObjects(op);
                for (Object o : objs) {
                    if (o instanceof Scalar) {
                        long val = ((Scalar) o).getUnsignedValue();
                        if (val > 0x10000) {
                            try {
                                Address a = toAddr(val);
                                String s = tryReadAsciiString(a);
                                if (s != null) {
                                    line.append("   ; \"").append(s).append("\"");
                                }
                            }
                            catch (Exception ex) {
                                // ignore
                            }
                        }
                    }
                }
            }
            w.println(line);
            ins = ins.getNext();
        }
        w.println();
    }

    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_stat_loader_annotated.asm"));
        dumpFunction(w, "main-stat-loader", "0048f220", "00490dbd");
        w.close();
        println("Wrote " + outDir + "steam_stat_loader_annotated.asm");
    }
}
