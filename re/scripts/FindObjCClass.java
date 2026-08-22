import ghidra.app.script.GhidraScript;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.FunctionIterator;
import java.util.*;

// GamesListTableViewCell's UIImageViews (icon + marker) carry no frame
// data in the nib -- their positions must be set in code. Check whether
// Ghidra's ARM Mach-O auto-analysis already resolved Objective-C class
// metadata into named functions like "-[GamesListTableViewCell ...]".
public class FindObjCClass extends GhidraScript {
    @Override
    public void run() throws Exception {
        String[] needles = { "GamesListTableViewCell", "CivListTableViewCell" };
        FunctionIterator it = currentProgram.getFunctionManager().getFunctions(true);
        Map<String, List<String>> hits = new LinkedHashMap<>();
        for (String n : needles) hits.put(n, new ArrayList<>());
        while (it.hasNext()) {
            Function f = it.next();
            String name = f.getName();
            for (String n : needles) {
                if (name.contains(n)) {
                    hits.get(n).add(f.getEntryPoint() + "\t" + name + "\tsize=" + f.getBody().getNumAddresses());
                }
            }
        }
        for (String n : needles) {
            println("=== matches for " + n + " (" + hits.get(n).size() + ") ===");
            for (String h : hits.get(n)) println("  " + h);
        }
    }
}
