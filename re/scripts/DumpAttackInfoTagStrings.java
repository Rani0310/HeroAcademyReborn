import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.mem.Memory;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// Dump the NUL-terminated ASCII string at every distinct 0x52xxxx literal
// address referenced by FUN_0048dd80 (the AttackInfo sub-parser), so the
// tag-name<->struct-offset table built from steam_attackinfo_parser_disasm.asm
// can be completed/verified for every field, not just the ones we already
// had target strings for.
public class DumpAttackInfoTagStrings extends GhidraScript {
    @Override
    public void run() throws Exception {
        String[] addrs = {
            "523184","5232a8","5232c0","5232d8","5232e4","5232f0","5232fc",
            "523308","523314","523328","523338","523344","523350","523360",
            "52336c","523378","523388","523398","5233a8","5233b8","5233c8",
            "5233d8","5233f0","523400","523418","52342c","523444","523454",
            "52346c","52347c","523490","5234a0","5234b0","5234b8","5234c4",
            "5234d8","5234e8","5234fc","523514","523520","523534","523548",
            "52355c","52356c"
        };
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_attackinfo_tag_strings.txt"));
        Memory mem = currentProgram.getMemory();
        for (String a : addrs) {
            Address addr = toAddr(Long.parseLong(a, 16));
            StringBuilder sb = new StringBuilder();
            try {
                Address cur = addr;
                for (int i = 0; i < 128; i++) {
                    byte b = mem.getByte(cur);
                    if (b == 0) break;
                    sb.append((char) (b & 0xFF));
                    cur = cur.add(1);
                }
            } catch (Exception e) {
                sb.append("<error: ").append(e.getMessage()).append(">");
            }
            w.println(a + "\t" + sb.toString());
        }
        w.close();
        println("Wrote " + outDir + "steam_attackinfo_tag_strings.txt");
    }
}
