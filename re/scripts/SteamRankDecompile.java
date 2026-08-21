import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.util.*;

public class SteamRankDecompile extends GhidraScript {
    @Override
    public void run() throws Exception {
        // every address the vtable walk found, deduped, tagged with owning class(es)
        String[][] entries = {
            {"GameBoard", "004775c0"}, {"GameBoard", "00477c90"}, {"GameBoard", "004e1460"},
            {"GameBoard", "0043d420"}, {"GameBoard", "004546b0"}, {"GameBoard", "004547d0"},
            {"GameBoard", "0043d4a0"}, {"GameBoard", "0043d4b0"}, {"GameBoard", "0043d4f0"},
            {"GameBoard", "0045c810"}, {"GameBoard", "00482b20"}, {"GameBoard", "004524c0"},
            {"GameBoard", "00452690"}, {"GameBoard", "004526d0"}, {"GameBoard", "00452880"},
            {"GameBoard", "004529e0"}, {"GameBoard", "00452a40"}, {"GameBoard", "00452b90"},
            {"GameBoard", "004518f0"}, {"GameBoard", "00453190"}, {"GameBoard", "00453200"},
            {"GameBoard", "004531d0"}, {"GameBoard", "00453270"}, {"GameBoard", "004532e0"},
            {"GameBoard", "00451900"}, {"GameBoard", "00453320"}, {"GameBoard", "00453500"},
            {"GameBoard", "00452d90"}, {"GameBoard", "00452db0"}, {"GameBoard", "00452e20"},
            {"GameBoard", "00452e80"}, {"GameBoard", "00452ef0"}, {"GameBoard", "00452f40"},
            {"GameBoard", "00452f70"}, {"GameBoard", "00478810"}, {"GameBoard", "00453050"},
            {"GameBoard", "004530a0"}, {"GameBoard", "00454150"}, {"GameBoard", "004541b0"},
            {"Entity", "004516a0"}, {"Entity", "00443470"}, {"Entity", "0043d3e0"},
            {"Entity", "0043d480"}, {"Entity", "004434f0"}, {"Entity", "00443540"},
            {"Entity", "00451690"}, {"Entity", "00443790"}, {"Entity", "00443ae0"},
            {"Entity", "00443c00"}, {"Entity", "00443c60"}, {"Entity", "004dd4fc"},
            {"Entity", "004dd502"}, {"Entity", "004dd508"}, {"Entity", "004dd50e"},
            {"Entity", "004dd514"}, {"Entity", "004dd51a"}, {"Entity", "00443210"},
            {"CandidateAction", "004dd3a6"}, {"CandidateAction", "0042a720"},
            {"CandidateAction", "004dd340"}, {"CandidateAction", "004dd3ac"},
        };

        Map<String, Set<String>> addrToClasses = new LinkedHashMap<>();
        for (String[] e : entries) {
            addrToClasses.computeIfAbsent(e[1], k -> new LinkedHashSet<>()).add(e[0]);
        }

        List<Function> funcs = new ArrayList<>();
        for (String addrStr : addrToClasses.keySet()) {
            Function f = getFunctionAt(toAddr(Long.parseLong(addrStr, 16)));
            if (f != null) funcs.add(f);
        }
        funcs.sort((a, b) -> Long.compare(b.getBody().getNumAddresses(), a.getBody().getNumAddresses()));

        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        PrintWriter rankW = new PrintWriter(new FileWriter(outDir + "steam_function_ranking.txt"));
        for (Function f : funcs) {
            rankW.println(f.getBody().getNumAddresses() + "\t" + f.getEntryPoint() + "\t" +
                addrToClasses.get(f.getEntryPoint().toString()) + "\t" + f.getName());
        }
        rankW.close();

        // decompile everything (only 58 functions total, all fairly small/medium)
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_decompiled.c"));
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);

        for (Function f : funcs) {
            monitor.checkCancelled();
            w.println("// ==== " + f.getEntryPoint() + "  size=" + f.getBody().getNumAddresses() +
                "  class=" + addrToClasses.get(f.getEntryPoint().toString()) + "  " + f.getName() + " ====");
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
        println("Wrote " + outDir + "steam_decompiled.c and steam_function_ranking.txt, " + funcs.size() + " functions");
    }
}
