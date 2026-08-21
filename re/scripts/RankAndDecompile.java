import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class RankAndDecompile extends GhidraScript {
    @Override
    public void run() throws Exception {
        String outDir = "/private/tmp/claude-501/-Users-user-Documents-git-HeroAcademy/f5ae6880-7141-4894-9ab0-15fa9bffea07/scratchpad/ghidra_out/";
        String srcFile = outDir + "class_vtables.txt";

        // parse "-> 0074f500 (thumb)" style lines, and track which CLASS block each
        // address appeared under, and how many distinct classes reference each address
        Pattern classPat = Pattern.compile("^CLASS (\\S+)");
        Pattern addrPat = Pattern.compile("-> ([0-9a-f]{8}) \\(thumb\\)");

        Map<String, Set<String>> addrToClasses = new LinkedHashMap<>();
        String currentClass = null;

        BufferedReader r = new BufferedReader(new FileReader(srcFile));
        String line;
        while ((line = r.readLine()) != null) {
            Matcher cm = classPat.matcher(line);
            if (cm.find()) {
                currentClass = cm.group(1);
                continue;
            }
            Matcher am = addrPat.matcher(line);
            if (am.find() && currentClass != null) {
                String addr = am.group(1);
                addrToClasses.computeIfAbsent(addr, k -> new LinkedHashSet<>()).add(currentClass);
            }
        }
        r.close();

        // exclude addresses shared across 2+ classes (generic/base-class boilerplate),
        // keep ones unique to a single class (most likely to be class-specific logic)
        List<String> candidates = new ArrayList<>();
        for (Map.Entry<String, Set<String>> e : addrToClasses.entrySet()) {
            if (e.getValue().size() == 1) {
                candidates.add(e.getKey());
            }
        }

        // rank by function byte size, descending
        List<Function> funcs = new ArrayList<>();
        for (String a : candidates) {
            Address addr = toAddr(Long.parseLong(a, 16));
            Function f = getFunctionAt(addr);
            if (f != null) {
                funcs.add(f);
            }
        }
        funcs.sort((f1, f2) -> Long.compare(
            f2.getBody().getNumAddresses(), f1.getBody().getNumAddresses()));

        PrintWriter rankOut = new PrintWriter(new FileWriter(outDir + "function_ranking.txt"));
        for (Function f : funcs) {
            rankOut.println(f.getBody().getNumAddresses() + "\t" + f.getEntryPoint() + "\t" +
                addrToClasses.get(f.getEntryPoint().toString()) + "\t" + f.getName(true));
        }
        rankOut.close();
        println("Total unique-to-one-class candidates: " + funcs.size());

        // decompile the top 25 largest
        int topN = Math.min(25, funcs.size());
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "decompiled_ranked.c"));
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        for (int i = 0; i < topN; i++) {
            monitor.checkCancelled();
            Function f = funcs.get(i);
            w.println("// ==== " + f.getEntryPoint() + "  size=" + f.getBody().getNumAddresses() +
                "  class=" + addrToClasses.get(f.getEntryPoint().toString()) + "  " + f.getName(true) + " ====");
            try {
                DecompileResults res = decomp.decompileFunction(f, 30, monitor);
                if (res != null && res.decompileCompleted() && res.getDecompiledFunction() != null) {
                    w.println(res.getDecompiledFunction().getC());
                }
                else {
                    w.println("// DECOMPILE FAILED: " + (res != null ? res.getErrorMessage() : "null result"));
                }
            }
            catch (Exception e) {
                w.println("// EXCEPTION: " + e.getMessage());
            }
            w.println();
        }
        w.close();
        decomp.dispose();
        println("Wrote " + outDir + "decompiled_ranked.c");
    }
}
