import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.mem.Memory;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;

// Every "MOV EDX,<addr>" constant feeding a FUN_0041d090/FUN_0041d0e0 tag
// comparison in FUN_0048d520, found via raw disassembly
// (steam_projectile_tag_disasm.asm) - reading the actual bytes at each
// resolves which XML tag name/value each struct offset corresponds to.
public class DumpProjectileTagStrings extends GhidraScript {
    @Override
    public void run() throws Exception {
        String[][] entries = {
            {"5231b0", "Art check (known)"},
            {"5231b4", "Art2 check (known)"},
            {"5231bc", "-> offset 0x3c (string, via 004029a0)"},
            {"5231c8", "-> offset 0x58 (string, via 004029a0)"},
            {"51ea7c", "-> offset 0x74 (string, via 004029a0)"},
            {"5231d4", "-> offset 0x90 (string, via 0040c2c0)"},
            {"5231e4", "-> offset 0xac (string, via 0040c2c0)"},
            {"522b28", "-> offset 0xc8/200 float (Speed, confirmed via FUN_00433680)"},
            {"5231f4", "-> offset 0xcc float"},
            {"523208", "-> outer check gating offset 0xd0 sub-checks"},
            {"523214", "-> offset 0xd0 = 0"},
            {"523218", "-> offset 0xd0 = 1"},
            {"523220", "-> offset 0xd0 = 2"},
            {"523228", "-> outer check gating offset 0xd4 sub-checks"},
            {"523234", "-> offset 0xd4 = 1"},
            {"523240", "-> offset 0xd4 = 2"},
            {"523248", "-> offset 0xd8 float"},
            {"523254", "-> offset 0xdc float"},
            {"523260", "-> offset 0xe0 flag byte"},
        };
        Memory mem = currentProgram.getMemory();
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_projectile_tag_strings.txt"));
        for (String[] e : entries) {
            Address a = toAddr(Long.parseLong(e[0], 16));
            String s = "(unreadable)";
            try {
                byte[] buf = new byte[80];
                int n = mem.getBytes(a, buf);
                StringBuilder sb = new StringBuilder();
                for (int i = 0; i < n; i++) {
                    byte b = buf[i];
                    if (b == 0) break;
                    sb.append((char) (b & 0xff));
                }
                s = sb.toString();
            } catch (Exception ex) {
                s = "(read failed: " + ex + ")";
            }
            w.println("0x" + e[0] + "  \"" + s + "\"   " + e[1]);
        }
        w.close();
        println("Wrote " + outDir + "steam_projectile_tag_strings.txt");
    }
}
