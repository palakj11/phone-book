/*
    Phonebook Application (.NET 8 / ASP.NET Core / ADO.NET)
    SQL Server Express schema and execution-ready stored procedures
    --------------------------------------------------------------------------
    Run once in SQL Server Management Studio (SSMS) or via sqlcmd:
        sqlcmd -S .\SQLEXPRESS -E -i sql\PhonebookDatabase.sql

    Creates database PhonebookDb (if missing), dbo.Contacts, and six stored
    procedures. Pagination is performed inside SQL Server with OFFSET / FETCH NEXT
    so only the rows for the active page are sent to the web server.
*/

IF DB_ID(N'PhonebookDb') IS NULL
BEGIN
    CREATE DATABASE [PhonebookDb];
END
GO

USE [PhonebookDb];
GO

IF OBJECT_ID(N'dbo.Contacts', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Contacts
    (
        Id           INT            IDENTITY(1,1) NOT NULL CONSTRAINT PK_Contacts PRIMARY KEY,
        Name         NVARCHAR(255)  NOT NULL,
        PhoneNumber  NVARCHAR(50)   NOT NULL,
        Email        NVARCHAR(255)  NULL,
        Address      NVARCHAR(MAX)  NULL,
        CreatedAt    DATETIME       NOT NULL CONSTRAINT DF_Contacts_CreatedAt DEFAULT (GETDATE())
    );

    -- Enforces unique phone numbers at the database level (SQL error 2627/2601).
    ALTER TABLE dbo.Contacts
        ADD CONSTRAINT UQ_Contacts_PhoneNumber UNIQUE (PhoneNumber);

    -- Supports deterministic name-ordered paging and name/phone/email search.
    CREATE INDEX IX_Contacts_Name ON dbo.Contacts (Name ASC, Id ASC);
    CREATE INDEX IX_Contacts_Email ON dbo.Contacts (Email ASC);
END
GO

/* -------------------------------------------------------------------------- */
/* sp_GetContactsPaged                                                         */
/* Accepts @PageNumber, @PageSize, optional @SearchTerm.                       */
/* Returns only the sliced page plus @TotalCount for pagination links.         */
/* -------------------------------------------------------------------------- */
IF OBJECT_ID(N'dbo.sp_GetContactsPaged', N'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_GetContactsPaged;
GO

CREATE PROCEDURE dbo.sp_GetContactsPaged
    @PageNumber  INT,
    @PageSize    INT,
    @SearchTerm  NVARCHAR(255) = NULL,
    @TotalCount  INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    IF (@PageNumber IS NULL OR @PageNumber < 1) SET @PageNumber = 1;
    IF (@PageSize IS NULL OR @PageSize < 1) SET @PageSize = 10;
    IF (@PageSize > 100) SET @PageSize = 100;

    DECLARE @Offset INT = (@PageNumber - 1) * @PageSize;
    DECLARE @Search NVARCHAR(257) = NULL;

    IF (@SearchTerm IS NOT NULL AND LTRIM(RTRIM(@SearchTerm)) <> '')
        SET @Search = N'%' + LTRIM(RTRIM(@SearchTerm)) + N'%';

    -- Only this page's rows leave SQL Server.
    SELECT
        c.Id,
        c.Name,
        c.PhoneNumber,
        c.Email,
        c.Address,
        c.CreatedAt
    FROM dbo.Contacts AS c
    WHERE
        @Search IS NULL
        OR c.Name LIKE @Search
        OR c.PhoneNumber LIKE @Search
        OR c.Email LIKE @Search
    ORDER BY c.Name ASC, c.Id ASC
    OFFSET @Offset ROWS
    FETCH NEXT @PageSize ROWS ONLY;

    -- Total matching records for the same filter, returned via OUTPUT parameter.
    SELECT @TotalCount = COUNT(1)
    FROM dbo.Contacts AS c
    WHERE
        @Search IS NULL
        OR c.Name LIKE @Search
        OR c.PhoneNumber LIKE @Search
        OR c.Email LIKE @Search;
END
GO

/* -------------------------------------------------------------------------- */
/* sp_GetContactById                                                           */
/* -------------------------------------------------------------------------- */
IF OBJECT_ID(N'dbo.sp_GetContactById', N'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_GetContactById;
GO

CREATE PROCEDURE dbo.sp_GetContactById
    @Id INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        Id,
        Name,
        PhoneNumber,
        Email,
        Address,
        CreatedAt
    FROM dbo.Contacts
    WHERE Id = @Id;
END
GO

/* -------------------------------------------------------------------------- */
/* sp_InsertContact                                                            */
/* Inserts a contact and returns the generated Id via @NewId OUTPUT.            */
/* -------------------------------------------------------------------------- */
IF OBJECT_ID(N'dbo.sp_InsertContact', N'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_InsertContact;
GO

CREATE PROCEDURE dbo.sp_InsertContact
    @Name        NVARCHAR(255),
    @PhoneNumber NVARCHAR(50),
    @Email       NVARCHAR(255) = NULL,
    @Address     NVARCHAR(MAX) = NULL,
    @NewId       INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.Contacts (Name, PhoneNumber, Email, Address, CreatedAt)
    VALUES (
        LTRIM(RTRIM(@Name)),
        LTRIM(RTRIM(@PhoneNumber)),
        NULLIF(LTRIM(RTRIM(@Email)), N''),
        NULLIF(LTRIM(RTRIM(@Address)), N''),
        GETDATE()
    );

    SET @NewId = CAST(SCOPE_IDENTITY() AS INT);
END
GO

/* -------------------------------------------------------------------------- */
/* sp_UpdateContact                                                            */
/* Returns 1 or 0 as a scalar result set so ADO.NET can detect a missing Id.    */
/* -------------------------------------------------------------------------- */
IF OBJECT_ID(N'dbo.sp_UpdateContact', N'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_UpdateContact;
GO

CREATE PROCEDURE dbo.sp_UpdateContact
    @Id          INT,
    @Name        NVARCHAR(255),
    @PhoneNumber NVARCHAR(50),
    @Email       NVARCHAR(255) = NULL,
    @Address     NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.Contacts
    SET
        Name        = LTRIM(RTRIM(@Name)),
        PhoneNumber = LTRIM(RTRIM(@PhoneNumber)),
        Email       = NULLIF(LTRIM(RTRIM(@Email)), N''),
        Address     = NULLIF(LTRIM(RTRIM(@Address)), N'')
    WHERE Id = @Id;

    SELECT @@ROWCOUNT AS AffectedRows;
END
GO

/* -------------------------------------------------------------------------- */
/* sp_DeleteContact                                                            */
/* Returns 1 or 0 as a scalar result set so ADO.NET can detect a missing Id.    */
/* -------------------------------------------------------------------------- */
IF OBJECT_ID(N'dbo.sp_DeleteContact', N'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_DeleteContact;
GO

CREATE PROCEDURE dbo.sp_DeleteContact
    @Id INT
AS
BEGIN
    SET NOCOUNT ON;

    DELETE FROM dbo.Contacts
    WHERE Id = @Id;

    SELECT @@ROWCOUNT AS AffectedRows;
END
GO

/* -------------------------------------------------------------------------- */
/* sp_ContactPhoneNumberExists                                                 */
/* Optional lightweight uniqueness check used by the Vue form before submit.   */
/* -------------------------------------------------------------------------- */
IF OBJECT_ID(N'dbo.sp_ContactPhoneNumberExists', N'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_ContactPhoneNumberExists;
GO

CREATE PROCEDURE dbo.sp_ContactPhoneNumberExists
    @PhoneNumber NVARCHAR(50),
    @ExcludeId   INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT CASE WHEN EXISTS (
        SELECT 1
        FROM dbo.Contacts
        WHERE PhoneNumber = LTRIM(RTRIM(@PhoneNumber))
          AND (@ExcludeId IS NULL OR Id <> @ExcludeId)
    ) THEN 1 ELSE 0 END AS ExistsFlag;
END
GO

/* -------------------------------------------------------------------------- */
/* Users (login auth)                                                          */
/* -------------------------------------------------------------------------- */
IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Users
    (
        Id           INT            IDENTITY(1,1) NOT NULL CONSTRAINT PK_Users PRIMARY KEY,
        Username     NVARCHAR(100)  NOT NULL,
        DisplayName  NVARCHAR(150)  NOT NULL,
        PasswordHash NVARCHAR(256)  NOT NULL,
        PasswordSalt NVARCHAR(128)  NOT NULL,
        CreatedAt    DATETIME       NOT NULL CONSTRAINT DF_Users_CreatedAt DEFAULT (GETDATE())
    );

    ALTER TABLE dbo.Users
        ADD CONSTRAINT UQ_Users_Username UNIQUE (Username);
END
GO

/* -------------------------------------------------------------------------- */
/* sp_GetUserByUsername                                                        */
/* Returns a single user row for credential verification (ADO.NET side).        */
/* -------------------------------------------------------------------------- */
IF OBJECT_ID(N'dbo.sp_GetUserByUsername', N'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_GetUserByUsername;
GO

CREATE PROCEDURE dbo.sp_GetUserByUsername
    @Username NVARCHAR(100)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT TOP (1)
        Id,
        Username,
        DisplayName,
        PasswordHash,
        PasswordSalt,
        CreatedAt
    FROM dbo.Users
    WHERE Username = LTRIM(RTRIM(@Username));
END
GO

/* -------------------------------------------------------------------------- */
/* sp_CreateUser                                                               */
/* Inserts a new user and returns the generated Id via @NewId OUTPUT.           */
/* -------------------------------------------------------------------------- */
IF OBJECT_ID(N'dbo.sp_CreateUser', N'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_CreateUser;
GO

CREATE PROCEDURE dbo.sp_CreateUser
    @Username     NVARCHAR(100),
    @DisplayName  NVARCHAR(150),
    @PasswordHash NVARCHAR(256),
    @PasswordSalt NVARCHAR(128),
    @NewId        INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.Users (Username, DisplayName, PasswordHash, PasswordSalt, CreatedAt)
    VALUES (
        LTRIM(RTRIM(@Username)),
        LTRIM(RTRIM(@DisplayName)),
        @PasswordHash,
        @PasswordSalt,
        GETDATE()
    );

    SET @NewId = CAST(SCOPE_IDENTITY() AS INT);
END
GO

/* -------------------------------------------------------------------------- */
/* Seed default admin user (username: admin, password: Admin@123)              */
/* Password is PBKDF2-HMAC-SHA256 (100000 iterations, 32-byte hash) stored as  */
/* Base64. Change the password after first login in a real deployment.          */
/* -------------------------------------------------------------------------- */
IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE Username = N'admin')
BEGIN
    INSERT INTO dbo.Users (Username, DisplayName, PasswordHash, PasswordSalt)
    VALUES (
        N'admin',
        N'Administrator',
        N'NODn2XO6nX7F5/xEM0oJ020W+RM6SQOiNVho6HpBvdE=',
        N'6DlZ+a1JJMNkPo+cvu9SFg=='
    );
END
GO

/* -------------------------------------------------------------------------- */
/* Optional sample data for manual testing (uncomment to use)                  */
/* -------------------------------------------------------------------------- */
/*
INSERT INTO dbo.Contacts (Name, PhoneNumber, Email, Address)
VALUES
    (N'Ada Lovelace',   N'+1-555-0101', N'ada@example.com',   N'London, UK'),
    (N'Grace Hopper',   N'+1-555-0102', N'grace@example.com', N'Arlington, VA'),
    (N'Alan Turing',    N'+1-555-0103', N'alan@example.com',  N'Manchester, UK'),
    (N'Barbara Liskov', N'+1-555-0104', N'barbara@example.com', N'Boston, MA');
GO
*/

PRINT 'PhonebookDb schema and stored procedures are ready for .NET 8 ADO.NET access (including login auth).';
GO
