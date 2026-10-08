import ghidra.app.script.GhidraScript;

public class CheckCompilerSpec extends GhidraScript {
    @Override
    public void run() throws Exception {
        println("compilerSpecID=" + currentProgram.getCompilerSpec().getCompilerSpecID().getIdAsString());
        println("compiler=" + currentProgram.getCompiler());
        println("languageID=" + currentProgram.getLanguageID().getIdAsString());
        println("executableFormat=" + currentProgram.getExecutableFormat());
    }
}
