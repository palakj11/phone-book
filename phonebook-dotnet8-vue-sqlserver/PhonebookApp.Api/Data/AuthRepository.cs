using System.Data;
using Microsoft.Data.SqlClient;
using PhonebookApp.Api.Models;

namespace PhonebookApp.Api.Data;

/// <summary>
/// ADO.NET repository for user lookup (login). Uses stored procedure only.
/// </summary>
public sealed class AuthRepository : IAuthRepository
{
    private readonly string _connectionString;

    public AuthRepository(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException(
                "Connection string 'DefaultConnection' is missing from appsettings.json.");
    }

    public async Task<User?> GetByUsernameAsync(string username)
    {
        await using SqlConnection connection = new(_connectionString);
        await using SqlCommand command = new("dbo.sp_GetUserByUsername", connection)
        {
            CommandType = CommandType.StoredProcedure
        };

        command.Parameters.Add(new SqlParameter("@Username", SqlDbType.NVarChar, 100)
        {
            Value = username.Trim()
        });

        await connection.OpenAsync();
        await using SqlDataReader reader = await command.ExecuteReaderAsync();
        if (!await reader.ReadAsync())
        {
            return null;
        }

        return new User
        {
            Id = reader.GetInt32(reader.GetOrdinal("Id")),
            Username = reader.GetString(reader.GetOrdinal("Username")),
            DisplayName = reader.GetString(reader.GetOrdinal("DisplayName")),
            PasswordHash = reader.GetString(reader.GetOrdinal("PasswordHash")),
            PasswordSalt = reader.GetString(reader.GetOrdinal("PasswordSalt")),
            CreatedAt = reader.GetDateTime(reader.GetOrdinal("CreatedAt"))
        };
    }

    public async Task<int> CreateUserAsync(string username, string displayName, string passwordHash, string passwordSalt)
    {
        try
        {
            await using SqlConnection connection = new(_connectionString);
            await using SqlCommand command = new("dbo.sp_CreateUser", connection)
            {
                CommandType = CommandType.StoredProcedure
            };

            command.Parameters.Add(new SqlParameter("@Username", SqlDbType.NVarChar, 100) { Value = username.Trim() });
            command.Parameters.Add(new SqlParameter("@DisplayName", SqlDbType.NVarChar, 150) { Value = displayName.Trim() });
            command.Parameters.Add(new SqlParameter("@PasswordHash", SqlDbType.NVarChar, 256) { Value = passwordHash });
            command.Parameters.Add(new SqlParameter("@PasswordSalt", SqlDbType.NVarChar, 128) { Value = passwordSalt });
            SqlParameter newId = new("@NewId", SqlDbType.Int) { Direction = ParameterDirection.Output };
            command.Parameters.Add(newId);

            await connection.OpenAsync();
            await command.ExecuteNonQueryAsync();
            return newId.Value is int id ? id : Convert.ToInt32(newId.Value);
        }
        catch (SqlException ex) when (ex.Number is 2627 or 2601)
        {
            throw new InvalidOperationException("That username is already taken.");
        }
    }
}
