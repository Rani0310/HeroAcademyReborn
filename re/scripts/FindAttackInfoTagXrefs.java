import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.Address;
import ghidra.program.model.address.AddressSetView;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.Instruction;
import ghidra.program.model.symbol.Reference;
import ghidra.program.model.symbol.ReferenceIterator;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.*;

// AttackInfo's nested XML attributes (AOEDamageConservation, AOEOnlyAtRange,
// AOEReplaceWithBlockers, ignoresBlockers, whirlwind, MagnetRange,
// Intercept, plus a handful of siblings for cross-reference) are parsed by
// a distinct sub-parser, FUN_0048dd80(AttackInfoStruct*, xmlNode) - called
// from FUN_0048f220 (the main per-unit-type loader) when it sees the
// "AttackInfo" child tag: MOV EAX,[EBX+0x204] (AttackInfoStruct* field on
// EntityTypeInfo); PUSH EDI (node); PUSH EAX; CALL 0x0048dd80
// (see re/findings/steam_stat_loader_annotated.asm:506-510).
//
// This script: (1) finds each tag string's address, (2) finds xrefs to
// confirm which land inside FUN_0048dd80, (3) dumps a full raw disassembly
// of FUN_0048dd80 (decompile of the sibling loader FUN_0048f220 already
// proved to drop string-literal operands, so go straight to disasm), and
// (4) also attempts a decompile for comparison.
public class FindAttackInfoTagXrefs extends GhidraScript {

    private Address minA, maxA;

    private Address findString(String s) throws Exception {
        byte[] pat = (s + "\0").getBytes(StandardCharsets.US_ASCII);
        return currentProgram.getMemory().findBytes(minA, maxA, pat, null, true, monitor);
    }

    @Override
    public void run() throws Exception {
        String outDir = System.getProperty("user.home") + "/Documents/git/HeroAcademy/re/findings/";
        new File(outDir).mkdirs();

        AddressSetView all = currentProgram.getMemory().getLoadedAndInitializedAddressSet();
        minA = all.getMinAddress();
        maxA = all.getMaxAddress();

        String[] tags = {
            "AOEDamageConservation", "AOEOnlyAtRange", "AOEReplaceWithBlockers",
            "ignoresBlockers", "whirlwind", "MagnetRange", "Intercept",
            "knockback", "radialKnockback", "arcingKnockback",
            "pierceMultiplier", "piercesPast", "AOEUsesGridDistance",
            "AOEOnlyAgainstCrystals", "rangedDamageMultiplier",
            "meleeDamageMultiplier", "leechPercentage", "RepeatedAttackBonus",
            "assaultBoost", "meleeAnim", "DestroyInventoryClass"
        };

        PrintWriter w = new PrintWriter(new FileWriter(outDir + "steam_attackinfo_tag_xrefs.txt"));
        for (String tag : tags) {
            Address strAddr = findString(tag);
            w.println("=== \"" + tag + "\" @" + strAddr + " ===");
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
            }
        }
        w.close();
        println("Wrote " + outDir + "steam_attackinfo_tag_xrefs.txt");

        // Raw disassembly of FUN_0048dd80
        Address start = toAddr(0x0048dd80L);
        Function f = getFunctionAt(start);
        PrintWriter w2 = new PrintWriter(new FileWriter(outDir + "steam_attackinfo_parser_disasm.asm"));
        if (f == null) {
            w2.println("// FUN_0048dd80 not found as a function");
        } else {
            Address end = f.getBody().getMaxAddress();
            w2.println("// Raw disassembly of FUN_0048dd80, " + start + " - " + end + " size=" + f.getBody().getNumAddresses());
            Instruction cur = getInstructionAt(start);
            while (cur != null && cur.getAddress().compareTo(end) <= 0) {
                w2.println(cur.getAddress() + "  " + cur);
                cur = cur.getNext();
            }
        }
        w2.close();
        println("Wrote " + outDir + "steam_attackinfo_parser_disasm.asm");

        // Also try a straight decompile for comparison / easier reading of control flow.
        PrintWriter w3 = new PrintWriter(new FileWriter(outDir + "steam_attackinfo_parser_decompiled.c"));
        if (f != null) {
            DecompInterface decomp = new DecompInterface();
            decomp.openProgram(currentProgram);
            DecompileResults res = decomp.decompileFunction(f, 120, monitor);
            w3.println("// ==== 0048dd80  FUN_0048dd80 (AttackInfo sub-parser) ====");
            if (res != null && res.decompileCompleted()) {
                w3.println(res.getDecompiledFunction().getC());
            } else {
                w3.println("// FAILED: " + (res != null ? res.getErrorMessage() : "null"));
            }
        } else {
            w3.println("// FUN_0048dd80 not found");
        }
        w3.close();
        println("Wrote " + outDir + "steam_attackinfo_parser_decompiled.c");
    }
}
