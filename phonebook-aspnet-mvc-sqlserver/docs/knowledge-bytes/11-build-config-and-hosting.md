# Byte 11: Configuration, build, and hosting

**Builds on:** Byte 2

**In plain terms:** The project needs configuration, a compiler/build process, and a local web server to run.

**The required files and tools:**
```text
web.config       connection strings and application settings
.vscode/tasks.json   MSBuild task configuration
.vscode/launch.json  launch/debug configuration
.csproj          project definition
IIS Express      local web hosting
```

**What's happening:** VS Code is the editor, while MSBuild compiles the .NET Framework project. IIS Express hosts the site locally for testing. The connection string in `web.config` tells the application how to connect to SQL Server Express.

**Why it matters:** Editing code is only one part of the workflow. The correct legacy build tools and Windows hosting environment are needed to compile and run this target framework.
