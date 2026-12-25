using PhonebookApp.Api.Models;

namespace PhonebookApp.Api.Data;

public interface IAuthRepository
{
    Task<User?> GetByUsernameAsync(string username);
}
