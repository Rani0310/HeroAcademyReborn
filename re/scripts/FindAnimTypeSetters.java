import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.listing.Function;
import ghidra.program.model.symbol.Reference;
import ghidra.program.model.symbol.ReferenceIterator;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.util.*;

// FUN_00449220(animTypeEnum, flag) is the "set current AnimType" sink found
// inside FUN_0042d720's reaction-dispatch block (steam_hp_ratio_callers_decompiled.c
// ~line 5654: iVar5 = FUN_00449220(iVar5,0), where iVar5 was just set to
// 0xf/0x10/0x13/0x14/0x15 = Damaged/DamagedUpgrade/KnockedOut/KnockedOutIdle/
// Death - matching FUN_00404120's string->enum table). ALL callers of this
// sink, binary-wide, are exactly the candidate set for "what decides the
// current AnimType" - the steady-state Idle(0)/IdleWeak(1)/IdleFull(3)
// picker (not yet found among FUN_0044dbf0's callers) should be one of them.
public class FindAnimTypeSetters extends GhidraScript {
    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();

        Address target = toAddr(0x00449220L);
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_animtype_setter_callers.txt"));

        Set<Function> callers = new LinkedHashSet<>();
        ReferenceIterator refs = currentProgram.getReferenceManager().getReferencesTo(target);
        while (refs.hasNext()) {
            Reference r = refs.next();
            Function caller = getFunctionContaining(r.getFromAddress());
            String key = caller != null
                ? r.getFromAddress() + "\t" + caller.getEntryPoint() + "\t" + caller.getName() + "\tsize=" + caller.getBody().getNumAddresses()
                : "(no containing function) from " + r.getFromAddress();
            w.println(key);
            if (caller != null) callers.add(caller);
        }
        w.close();
        println("Wrote " + outDir + "steam_animtype_setter_callers.txt, " + callers.size() + " unique functions");

        PrintWriter wc = new PrintWriter(new FileWriter(outDir + "steam_animtype_setter_callers_decompiled.c"));
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);
        for (Function f : callers) {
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
        println("Wrote " + outDir + "steam_animtype_setter_callers_decompiled.c");
    }
}
