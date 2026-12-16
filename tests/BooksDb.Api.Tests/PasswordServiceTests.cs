using BooksDb.Api.Models;
using BooksDb.Api.Services;
using Microsoft.AspNetCore.Identity;

namespace BooksDb.Api.Tests;

public sealed class PasswordServiceTests
{
    [Fact]
    public void Hash_is_not_the_password_and_can_be_verified()
    {
        var passwords = new PasswordService(new PasswordHasher<UserAccount>());
        const string password = "correct horse battery staple";

        var hash = passwords.Hash(password);

        Assert.NotEqual(password, hash);
        Assert.Equal(PasswordVerificationResult.Success, passwords.Verify(hash, password));
    }

    [Fact]
    public void Incorrect_password_is_rejected()
    {
        var passwords = new PasswordService(new PasswordHasher<UserAccount>());
        var hash = passwords.Hash("correct horse battery staple");

        Assert.Equal(PasswordVerificationResult.Failed, passwords.Verify(hash, "incorrect password"));
    }

    [Fact]
    public void Missing_user_still_verifies_against_a_dummy_hash()
    {
        var passwords = new PasswordService(new PasswordHasher<UserAccount>());

        Assert.Equal(PasswordVerificationResult.Failed, passwords.Verify(null, "incorrect password"));
    }
}
