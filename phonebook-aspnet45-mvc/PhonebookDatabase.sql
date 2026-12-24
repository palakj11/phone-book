/*
    Phonebook Application - SQL Server Express schema and stored procedures
    ----------------------------------------------------------------------
    - Creates database PhonebookDb (if missing)
    - Creates dbo.Contacts table
    - Creates page-aware CRUD stored procedures using ADO.NET-friendly parameters

    Run this script in SQL Server Management Studio (SSMS) or sqlcmd.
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
        Id           INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Contacts PRIMARY KEY,
        Name         NVARCHAR(255)     NOT NULL,
        PhoneNumber  NVARCHAR(50)      NOT NULL,
        Email        NVARCHAR(255)     NULL,
        Address      NVARCHAR(MAX)     NULL,
        CreatedAt    DATETIME          NOT NULL CONSTRAINT DF_Contacts_CreatedAt DEFAULT (GETDATE())
    );

    -- Unique constraint enforces one contact per phone number at the database level.
    ALTER TABLE dbo.Contacts
        ADD CONSTRAINT UQ_Contacts_PhoneNumber UNIQUE (PhoneNumber);

    -- Supports name-ordered paging and name/phone search.
    CREATE INDEX IX_Contacts_Name ON dbo.Contacts (Name ASC);
    CREATE INDEX IX_Contacts_Email ON dbo.Contacts (Email ASC);
END
GO

/* -------------------------------------------------------------------------- */
/* sp_GetContactsPaged                                                         */
/* Returns only the rows needed for the requested page (OFFSET/FETCH).         */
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

    ;WITH FilteredContacts AS
    (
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
    )
    SELECT
        Id,
        Name,
        PhoneNumber,
        Email,
        Address,
        CreatedAt
    FROM FilteredContacts
    ORDER BY Name ASC, Id ASC
    OFFSET @Offset ROWS
    FETCH NEXT @PageSize ROWS ONLY;

    -- Total count for pagination links (returned as output parameter and result set).
    SELECT @TotalCount = COUNT(1)
    FROM dbo.Contacts AS c
    WHERE
        @Search IS NULL
        OR c.Name LIKE @Search
        OR c.PhoneNumber LIKE @Search
        OR c.Email LIKE @Search;

    SELECT @TotalCount AS TotalCount;
END
GO

/* -------------------------------------------------------------------------- */
/* sp_GetContactById                                                          */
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
/* sp_InsertContact                                                           */
/* Inserts a new contact and returns the generated Id.                         */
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

    SELECT @NewId AS NewId;
END
GO

/* -------------------------------------------------------------------------- */
/* sp_UpdateContact                                                           */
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
        Name = LTRIM(RTRIM(@Name)),
        PhoneNumber = LTRIM(RTRIM(@PhoneNumber)),
        Email = NULLIF(LTRIM(RTRIM(@Email)), N''),
        Address = NULLIF(LTRIM(RTRIM(@Address)), N'')
    WHERE Id = @Id;

    SELECT @@ROWCOUNT AS AffectedRows;
END
GO

/* -------------------------------------------------------------------------- */
/* sp_DeleteContact                                                           */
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
/* Optional: sample data for manual testing (uncomment to use)                 */
/* -------------------------------------------------------------------------- */
/*
INSERT INTO dbo.Contacts (Name, PhoneNumber, Email, Address)
VALUES
    (N'Ada Lovelace',    N'+1-555-0101', N'ada@example.com',    N'London, UK'),
    (N'Grace Hopper',    N'+1-555-0102', N'grace@example.com',  N'Arlington, VA'),
    (N'Alan Turing',     N'+1-555-0103', N'alan@example.com',   N'Manchester, UK'),
    (N'Barbara Liskov',  N'+1-555-0104', N'barbara@example.com',N'Boston, MA');
GO
*/

PRINT 'PhonebookDb schema and stored procedures are ready.';
GO
