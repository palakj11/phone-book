# PUTTING IT TOGETHER

The browser requests a page, and the MVC controller receives that request. The controller calls `IContactRepository`, whose ADO.NET implementation executes the appropriate stored procedure in SQL Server. SQL Server returns only the requested page of contacts plus the total count. The controller passes that result to the Razor view, which renders the contact table and pagination links. For create, update, and delete actions, the same separation applies: the view submits an action, the controller coordinates it, and the repository invokes the corresponding stored procedure.

## Assignment deliverables checklist

- C# source code with domain models, repository interface, and repository implementation
- Razor views and required assets
- `.csproj` project file
- `.vscode/tasks.json` and `.vscode/launch.json`
- SQL script with table and stored procedures
- Documentation for installation, configuration, build, and execution
