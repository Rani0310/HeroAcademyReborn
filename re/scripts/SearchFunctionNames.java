import ghidra.app.script.GhidraScript;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.FunctionIterator;

public class SearchFunctionNames extends GhidraScript {
    @Override
    public void run() throws Exception {
        String[] keywords = {
            "damage", "Damage", "attack", "Attack", "combat", "Combat",
            "resolve", "Resolve", "apply", "Apply", "hitpoint", "HitPoint",
            "Hitpoint", "defense", "Defense", "power", "Power", "knockout",
            "KnockOut", "Knockout"
        };
        FunctionIterator it = currentProgram.getFunctionManager().getFunctions(true);
        while (it.hasNext()) {
            Function f = it.next();
            String name = f.getName();
            if (name.startsWith("FUN_")) continue;
            for (String kw : keywords) {
                if (name.contains(kw)) {
                    println(f.getEntryPoint() + "\t" + name);
                    break;
                }
            }
        }
    }
}
