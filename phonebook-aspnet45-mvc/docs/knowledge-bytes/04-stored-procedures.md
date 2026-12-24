# Byte 4: Why stored procedures?

**Builds on:** Byte 3

**In plain terms:** A stored procedure is a named SQL operation saved in the database. Instead of assembling SQL statements throughout C# code, the repository calls a known procedure.

**The required procedures:**
```text
sp_GetContactsPaged
sp_GetContactById
sp_InsertContact
sp_UpdateContact
sp_DeleteContact
```

**What's happening:** Each procedure has one database responsibility. The paged procedure returns a page of contacts and the total number of matching contacts. The others perform one-record retrieval or a CRUD operation.

**Why it matters:** This keeps SQL operations centralized and makes the C# data-access layer easier to maintain. The brief explicitly requires stored procedures and prohibits ORM frameworks.
