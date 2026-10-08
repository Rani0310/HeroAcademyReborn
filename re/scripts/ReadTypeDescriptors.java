import ghidra.app.script.GhidraScript;
import ghidra.app.util.demangler.DemangledObject;
import ghidra.app.util.demangler.Demangler;
import ghidra.app.util.demangler.DemanglerOptions;
import ghidra.app.util.demangler.microsoft.MicrosoftDemangler;
import ghidra.program.model.address.Address;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.*;

public class ReadTypeDescriptors extends GhidraScript {
    @Override
    public void run() throws Exception {
        List<String> addrStrings = Files.readAllLines(Paths.get(
            "/tmp/steam_typedesc_addrs.txt"));

        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_classnames.txt"));

        Demangler demangler = new MicrosoftDemangler();
        DemanglerOptions options = new DemanglerOptions();

        int ok = 0, failed = 0;
        Set<String> uniqueClassNames = new TreeSet<>();

        for (String a : addrStrings) {
            monitor.checkCancelled();
            Address addr = toAddr(Long.parseLong(a, 16));
            // TypeDescriptor layout (32-bit MSVC): pVFTable(4) + spare(4) + name (mangled, NUL-terminated)
            Address nameAddr = addr.add(8);
            StringBuilder mangled = new StringBuilder();
            try {
                for (int i = 0; i < 300; i++) {
                    byte b = getByte(nameAddr.add(i));
                    if (b == 0) break;
                    mangled.append((char) (b & 0xFF));
                }
            }
            catch (Exception e) {
                failed++;
                continue;
            }
            String mangledStr = mangled.toString();
            if (mangledStr.isEmpty() || !mangledStr.startsWith(".?A")) {
                failed++;
                continue;
            }

            String demangledName = null;
            try {
                DemangledObject demangled = demangler.demangle(mangledStr, options);
                if (demangled != null) demangledName = demangled.toString();
            }
            catch (Exception e) {
                // fall through, use raw mangled form below
            }

            ok++;
            if (demangledName != null) {
                w.println(addr + "\t" + mangledStr + "\t" + demangledName);
                uniqueClassNames.add(demangledName);
            }
            else {
                w.println(addr + "\t" + mangledStr + "\t(demangle failed)");
            }
        }
        w.close();

        PrintWriter w2 = new PrintWriter(new FileWriter(outDir + "steam_classnames_unique.txt"));
        for (String n : uniqueClassNames) w2.println(n);
        w2.close();

        println("ok=" + ok + " failed=" + failed + " uniqueClassNames=" + uniqueClassNames.size());
    }
}
