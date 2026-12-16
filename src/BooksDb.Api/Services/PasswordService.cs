using System.Security.Cryptography;
using BooksDb.Api.Models;
using Microsoft.AspNetCore.Identity;

namespace BooksDb.Api.Services;

public sealed class PasswordService(IPasswordHasher<UserAccount> passwordHasher)
{
    private readonly string dummyHash = passwordHasher.HashPassword(
        new UserAccount(),
        Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)));

    public string Hash(string password) =>
        passwordHasher.HashPassword(new UserAccount(), password);

    public PasswordVerificationResult Verify(string? storedHash, string password)
    {
        var hashToVerify = storedHash ?? dummyHash;
        return passwordHasher.VerifyHashedPassword(new UserAccount(), hashToVerify, password);
    }
}
