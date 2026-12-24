using System.Data;
using Microsoft.Data.SqlClient;
using PhonebookApp.Api.Exceptions;
using PhonebookApp.Api.Models;

namespace PhonebookApp.Api.Data;

/// <summary>
/// ADO.NET repository calling T-SQL stored procedures exclusively.
/// Every connection and command is disposed via 'await using', and all inputs
/// are passed as typed SqlParameter instances (never string concatenation).
/// </summary>
public sealed class ContactRepository : IContactRepository
{
    private const int MaxPageSize = 100;

    private readonly string _connectionString;

    public ContactRepository(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException(
                "Connection string 'DefaultConnection' is missing from appsettings.json.");
    }

    public async Task<PagedResult<Contact>> GetPagedAsync(int pageNumber, int pageSize, string? searchTerm)
    {
        int safePage = Math.Max(1, pageNumber);
        int safeSize = Math.Clamp(pageSize, 1, MaxPageSize);

        await using SqlConnection connection = new(_connectionString);
        await using SqlCommand command = CreateProcedureCommand("dbo.sp_GetContactsPaged", connection);
        AddParameter(command, "@PageNumber", SqlDbType.Int, safePage);
        AddParameter(command, "@PageSize", SqlDbType.Int, safeSize);
        AddParameter(command, "@SearchTerm", SqlDbType.NVarChar,
            string.IsNullOrWhiteSpace(searchTerm) ? DBNull.Value : (object)searchTerm.Trim(), 255);
        SqlParameter totalCountParameter = AddOutputParameter(command, "@TotalCount", SqlDbType.Int);

        await connection.OpenAsync();

        List<Contact> items = new();
        await using (SqlDataReader reader = await command.ExecuteReaderAsync())
        {
            while (await reader.ReadAsync())
            {
                items.Add(MapContact(reader));
            }
        }

        // Output parameters are populated once the reader has completed.
        int totalCount = totalCountParameter.Value is int count ? count : 0;

        return new PagedResult<Contact>
        {
            Items = items,
            TotalCount = totalCount,
            CurrentPage = safePage,
            PageSize = safeSize
        };
    }

    public async Task<Contact?> GetByIdAsync(int id)
    {
        await using SqlConnection connection = new(_connectionString);
        await using SqlCommand command = CreateProcedureCommand("dbo.sp_GetContactById", connection);
        AddParameter(command, "@Id", SqlDbType.Int, id);

        await connection.OpenAsync();
        await using SqlDataReader reader = await command.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapContact(reader) : null;
    }

    public async Task<int> InsertAsync(Contact contact)
    {
        try
        {
            await using SqlConnection connection = new(_connectionString);
            await using SqlCommand command = CreateProcedureCommand("dbo.sp_InsertContact", connection);
            AddParameter(command, "@Name", SqlDbType.NVarChar, contact.Name.Trim(), 255);
            AddParameter(command, "@PhoneNumber", SqlDbType.NVarChar, contact.PhoneNumber.Trim(), 50);
            AddParameter(command, "@Email", SqlDbType.NVarChar, NormalizeOptional(contact.Email), 255);
            AddParameter(command, "@Address", SqlDbType.NVarChar, NormalizeOptional(contact.Address), -1);
            SqlParameter newIdParameter = AddOutputParameter(command, "@NewId", SqlDbType.Int);

            await connection.OpenAsync();
            await command.ExecuteNonQueryAsync();

            return Convert.ToInt32(newIdParameter.Value);
        }
        catch (SqlException ex) when (IsUniquePhoneViolation(ex))
        {
            throw new DuplicatePhoneNumberException(contact.PhoneNumber.Trim());
        }
    }

    public async Task<bool> UpdateAsync(Contact contact)
    {
        try
        {
            await using SqlConnection connection = new(_connectionString);
            await using SqlCommand command = CreateProcedureCommand("dbo.sp_UpdateContact", connection);
            AddParameter(command, "@Id", SqlDbType.Int, contact.Id);
            AddParameter(command, "@Name", SqlDbType.NVarChar, contact.Name.Trim(), 255);
            AddParameter(command, "@PhoneNumber", SqlDbType.NVarChar, contact.PhoneNumber.Trim(), 50);
            AddParameter(command, "@Email", SqlDbType.NVarChar, NormalizeOptional(contact.Email), 255);
            AddParameter(command, "@Address", SqlDbType.NVarChar, NormalizeOptional(contact.Address), -1);

            await connection.OpenAsync();

            // The procedure ends with SELECT @@ROWCOUNT AS AffectedRows; SET NOCOUNT ON
            // makes ExecuteNonQuery return -1, so read the scalar result instead.
            object? scalar = await command.ExecuteScalarAsync();
            return Convert.ToInt32(scalar) > 0;
        }
        catch (SqlException ex) when (IsUniquePhoneViolation(ex))
        {
            throw new DuplicatePhoneNumberException(contact.PhoneNumber.Trim());
        }
    }

    public async Task<bool> DeleteAsync(int id)
    {
        await using SqlConnection connection = new(_connectionString);
        await using SqlCommand command = CreateProcedureCommand("dbo.sp_DeleteContact", connection);
        AddParameter(command, "@Id", SqlDbType.Int, id);

        await connection.OpenAsync();
        object? scalar = await command.ExecuteScalarAsync();
        return Convert.ToInt32(scalar) > 0;
    }

    public async Task<bool> PhoneNumberExistsAsync(string phoneNumber, int? excludeId = null)
    {
        await using SqlConnection connection = new(_connectionString);
        await using SqlCommand command = CreateProcedureCommand("dbo.sp_ContactPhoneNumberExists", connection);
        AddParameter(command, "@PhoneNumber", SqlDbType.NVarChar, phoneNumber.Trim(), 50);
        AddParameter(command, "@ExcludeId", SqlDbType.Int, excludeId.HasValue ? excludeId.Value : DBNull.Value);

        await connection.OpenAsync();
        object? scalar = await command.ExecuteScalarAsync();
        return Convert.ToInt32(scalar) == 1;
    }

    private static SqlCommand CreateProcedureCommand(string procedureName, SqlConnection connection) =>
        new(procedureName, connection) { CommandType = CommandType.StoredProcedure };

    private static SqlParameter AddParameter(
        SqlCommand command, string name, SqlDbType type, object value, int size = 0)
    {
        SqlParameter parameter = new(name, type) { Value = value };
        if (size != 0)
        {
            parameter.Size = size;
        }

        command.Parameters.Add(parameter);
        return parameter;
    }

    private static SqlParameter AddOutputParameter(SqlCommand command, string name, SqlDbType type)
    {
        SqlParameter parameter = new(name, type) { Direction = ParameterDirection.Output };
        command.Parameters.Add(parameter);
        return parameter;
    }

    private static object NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? DBNull.Value : value.Trim();

    private static bool IsUniquePhoneViolation(SqlException ex) =>
        ex.Number is 2627 or 2601; // unique constraint / unique index violation

    private static Contact MapContact(SqlDataReader reader) => new()
    {
        Id = reader.GetInt32(reader.GetOrdinal("Id")),
        Name = reader.GetString(reader.GetOrdinal("Name")),
        PhoneNumber = reader.GetString(reader.GetOrdinal("PhoneNumber")),
        Email = reader.IsDBNull(reader.GetOrdinal("Email"))
            ? null
            : reader.GetString(reader.GetOrdinal("Email")),
        Address = reader.IsDBNull(reader.GetOrdinal("Address"))
            ? null
            : reader.GetString(reader.GetOrdinal("Address")),
        CreatedAt = reader.GetDateTime(reader.GetOrdinal("CreatedAt"))
    };
}
