using PhonebookApp.Api.Models;

namespace PhonebookApp.Api.Data;

public interface IAuthRepository
{
    Task<User?> GetByUsernameAsync(string username);
    Task<int> CreateUserAsync(string username, string displayName, string passwordHash, string passwordSalt);
}
