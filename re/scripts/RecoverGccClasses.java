import classrecovery.RTTIGccClassRecoverer;
import classrecovery.RecoveredClass;
import ghidra.app.script.GhidraScript;
import ghidra.program.model.listing.Function;
import java.io.File;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.util.List;

public class RecoverGccClasses extends GhidraScript {
    @Override
    public void run() throws Exception {
        RTTIGccClassRecoverer recoverer = new RTTIGccClassRecoverer(
            currentProgram, state.getTool(), this,
            true,  // createBookmarks
            true,  // useShortTemplateNames
            true,  // nameVfunctions
            true,  // makeVfunctionsThisCalls
            false, // isDwarfLoaded
            monitor
        );

        if (!recoverer.containsRTTI()) {
            println("NO_RTTI_FOUND");
            return;
        }
        println("RTTI_FOUND=true");

        println("Fixing up program (finding missing constructors/destructors)...");
        recoverer.fixUpProgram();

        println("Recovering classes from RTTI/vtables...");
        List<RecoveredClass> classes = recoverer.createRecoveredClasses();

        if (classes == null) {
            println("RECOVERY_RETURNED_NULL");
            return;
        }

        println("RECOVERED_CLASS_COUNT=" + classes.size());

        String outDir = "/private/tmp/claude-501/-Users-user-Documents-git-HeroAcademy/f5ae6880-7141-4894-9ab0-15fa9bffea07/scratchpad/ghidra_out/";
        new File(outDir).mkdirs();
        PrintWriter w = new PrintWriter(new FileWriter(outDir + "recovered_classes.txt"));
        for (RecoveredClass c : classes) {
            w.println("CLASS\t" + c.getName());
            for (Function f : c.getConstructorList()) {
                w.println("  ctor\t" + f.getEntryPoint() + "\t" + f.getName());
            }
            for (Function f : c.getDestructorList()) {
                w.println("  dtor\t" + f.getEntryPoint() + "\t" + f.getName());
            }
            for (Function f : c.getAllVirtualFunctions()) {
                w.println("  vfunc\t" + f.getEntryPoint() + "\t" + f.getName());
            }
        }
        w.close();
        println("Wrote report to " + outDir + "recovered_classes.txt");
    }
}
