import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.address.AddressSetView;
import ghidra.program.model.listing.Function;
import ghidra.program.model.symbol.Reference;
import ghidra.program.model.symbol.ReferenceIterator;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.*;

// Same technique as FindStatTagXrefs.java, applied to the puppet AnimName
// vocabulary (Idle/IdleFull/IdleWeak/IdleActive/...) instead of database.xml
// stat tags -- these strings appear in .Puppet XML's Anim type='...'
// attribute, so xrefs to each string constant should point at the
// XML-loading code that maps that name to whatever internal AnimType
// enum/index the engine uses. That, in turn, is the thread to pull on to
// find where hp-fraction decides between IdleFull/Idle/IdleWeak at runtime.
public class FindIdleAnimXrefs extends GhidraScript {

    private Address minA, maxA;

    private Address findString(String s) throws Exception {
        byte[] pat = (s + "\0").getBytes(StandardCharsets.US_ASCII);
        return currentProgram.getMemory().findBytes(minA, maxA, pat, null, true, monitor);
    }

    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_idle_anim_xrefs.txt"));

        AddressSetView all = currentProgram.getMemory().getLoadedAndInitializedAddressSet();
        minA = all.getMinAddress();
        maxA = all.getMaxAddress();

        String[] names = {
            "Idle", "IdleFull", "IdleWeak", "IdleActive",
            "Select", "Move", "Attack", "Damaged", "KnockedOut", "KnockedOutIdle"
        };

        Set<Function> toDecompile = new LinkedHashSet<>();

        for (String name : names) {
            Address strAddr = findString(name);
            w.println("=== \"" + name + "\" @" + strAddr + " ===");
            if (strAddr == null) continue;
            ReferenceIterator refs = currentProgram.getReferenceManager().getReferencesTo(strAddr);
            Set<String> seen = new LinkedHashSet<>();
            while (refs.hasNext()) {
                Reference r = refs.next();
                Function caller = getFunctionContaining(r.getFromAddress());
                String key = caller != null
                    ? r.getFromAddress() + "\t" + caller.getEntryPoint() + "\t" + caller.getName() + "\tsize=" + caller.getBody().getNumAddresses()
                    : "(no containing function) from " + r.getFromAddress();
                if (seen.add(key)) w.println("  " + key);
                if (caller != null) toDecompile.add(caller);
            }
        }
        w.close();
        println("Wrote " + outDir + "steam_idle_anim_xrefs.txt");

        PrintWriter wc = new PrintWriter(new FileWriter(outDir + "steam_idle_anim_decompiled.c"));
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);
        for (Function f : toDecompile) {
            wc.println("// ================= " + f.getEntryPoint() + " " + f.getName() + " =================");
            DecompileResults res = decomp.decompileFunction(f, 60, monitor);
            if (res != null && res.decompileCompleted()) {
                wc.println(res.getDecompiledFunction().getC());
            } else {
                wc.println("// decompile failed");
            }
            wc.println();
        }
        wc.close();
        println("Wrote " + outDir + "steam_idle_anim_decompiled.c");
    }
}
