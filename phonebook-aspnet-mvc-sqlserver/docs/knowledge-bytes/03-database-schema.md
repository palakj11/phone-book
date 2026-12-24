# Byte 3: The Contacts table

**Builds on:** Byte 1

**In plain terms:** SQL Server stores each contact as one row in a table. Each row has an ID and the person's contact details.

**The code:**
```sql
CREATE TABLE Contacts (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(255) NOT NULL,
    PhoneNumber NVARCHAR(50) NOT NULL UNIQUE,
    Email NVARCHAR(255) NULL,
    Address NVARCHAR(MAX) NULL,
    CreatedAt DATETIME NOT NULL DEFAULT GETDATE()
);
```

**What's happening:** `IDENTITY` generates IDs automatically. `PRIMARY KEY` uniquely identifies a row. `UNIQUE` prevents duplicate phone numbers. `NOT NULL` requires a value; `NULL` allows it to be omitted. `GETDATE()` supplies the creation timestamp.

**Why it matters:** Database constraints protect data even when requests do not come through the website.
