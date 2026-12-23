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
import java.util.LinkedHashSet;
import java.util.Set;

// Stomping a knocked-out unit. Anchors, each a site inside the function
// to dump (the containing function is decompiled, with its callers):
//   0044f8f8 reads victoryDamageOnCorpseStomp (0x5a095c)
//   0045a21f compares against knockoutDeathThreshold (0x5a08dc)
//   00445a30 the "target is a stompable corpse" check (state 9 + the
//            corpse type's CanStomp bit, +0x19c & 0x80, cleared by
//            <CannotStomp/>); its callers 0042c496 / 00444b41 / 0044554e
//   0042c478 / 0042c62e read AutoStomp (+0x19a & 1)
//   00434c7a / 00434ed6 load the stomp sound / CorpseStomp01 effect
//   004a2848 parses the puzzle's <onStomp> trigger
public class DecompileStomp extends GhidraScript {

    private Function containing(long addr) {
        Address a = toAddr(addr);
        Function f = getFunctionContaining(a);
        if (f == null) {
            try {
                disassemble(a);
                f = createFunction(a, null);
            }
            catch (Exception e) {
                // leave null
            }
        }
        return f;
    }

    @Override
    public void run() throws Exception {
        long[] anchors = {
            0x0044f8f8L, 0x0045a21fL, 0x00445a30L, 0x0042c496L, 0x0044554eL,
            0x0042c478L, 0x0042c62eL, 0x00434c7aL, 0x00434ed6L, 0x004a2848L,
        };
        Set<Function> fns = new LinkedHashSet<>();
        for (long a : anchors) {
            Function f = containing(a);
            if (f != null) fns.add(f);
            else println("no function at " + Long.toHexString(a));
        }
        DecompInterface decomp = new DecompInterface();
        decomp.openProgram(currentProgram);
        File out = new File(getSourceFile().getParentFile().getParentFile(),
            "findings/steam_stomp.c");
        try (PrintWriter w = new PrintWriter(new FileWriter(out))) {
            for (Function f : fns) {
                w.println("================= " + f.getEntryPoint() + " " + f.getName()
                    + " size=" + f.getBody().getNumAddresses() + " =================");
                w.println("callers:");
                ReferenceIterator refs = currentProgram.getReferenceManager()
                    .getReferencesTo(f.getEntryPoint());
                int n = 0;
                while (refs.hasNext() && n < 30) {
                    Reference r = refs.next();
                    Function c = getFunctionContaining(r.getFromAddress());
                    w.println("  " + r.getFromAddress() + "  "
                        + (c != null ? c.getEntryPoint() + " " + c.getName() : "(none)"));
                    n++;
                }
                DecompileResults res = decomp.decompileFunction(f, 240, monitor);
                if (res != null && res.decompileCompleted()) {
                    w.println(res.getDecompiledFunction().getC());
                }
                else {
                    w.println("(decompile failed)");
                }
                w.println();
            }
        }
        println("wrote " + out);
    }
}
