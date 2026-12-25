using System.ComponentModel.DataAnnotations;

namespace BooksDb.Api.Models;

public sealed class UserAccount;

public sealed record UserProfile(
    long Id,
    string Username,
    string Email,
    string? FirstName,
    string? LastName,
    string Role,
    bool MustChangePassword,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt);

public sealed record UserCredentials(
    long Id,
    string Username,
    string Email,
    string PasswordHash,
    string? FirstName,
    string? LastName,
    string Role,
    bool MustChangePassword,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt);

public sealed record AuthResponse(UserProfile User, string AccessToken, DateTimeOffset ExpiresAt);
public sealed class PasswordChangeRequest
{
    [Required]
    public string Login { get; init; } = string.Empty;

    [Required]
    public string CurrentPassword { get; init; } = string.Empty;

    [Required, StringLength(128, MinimumLength = 12)]
    public string NewPassword { get; init; } = string.Empty;
}
public sealed class AuthenticatedPasswordChangeRequest
{
    [Required]
    public string CurrentPassword { get; init; } = string.Empty;

    [Required, StringLength(128, MinimumLength = 12)]
    public string NewPassword { get; init; } = string.Empty;
}
public sealed class AdminCreateUserRequest
{
    [Required, StringLength(50, MinimumLength = 3)]
    public string Username { get; init; } = string.Empty;

    [Required, EmailAddress, StringLength(254)]
    public string Email { get; init; } = string.Empty;

    [Required, StringLength(100, MinimumLength = 1)]
    public string FirstName { get; init; } = string.Empty;

    [Required, StringLength(100, MinimumLength = 1)]
    public string LastName { get; init; } = string.Empty;

    [Required, StringLength(128, MinimumLength = 12)]
    public string Password { get; init; } = string.Empty;

    public bool MustChangePassword { get; init; }
}
public sealed record AdminUserProfile(
    long Id,
    string Username,
    string Email,
    string Role,
    bool MustChangePassword,
    DateTimeOffset CreatedAt);

public sealed class RegisterRequest
{
    [Required, StringLength(50, MinimumLength = 3)]
    public string Username { get; init; } = string.Empty;

    [Required, EmailAddress, StringLength(254)]
    public string Email { get; init; } = string.Empty;

    [Required, StringLength(128, MinimumLength = 12)]
    public string Password { get; init; } = string.Empty;

    [StringLength(100)]
    public string? FirstName { get; init; }

    [StringLength(100)]
    public string? LastName { get; init; }
}

public sealed class LoginRequest
{
    [Required, StringLength(254)]
    public string Login { get; init; } = string.Empty;

    [Required, StringLength(128, MinimumLength = 1)]
    public string Password { get; init; } = string.Empty;
}

public sealed class UserProfilePutRequest
{
    [Required, StringLength(50, MinimumLength = 3)]
    public string Username { get; init; } = string.Empty;

    [Required, EmailAddress, StringLength(254)]
    public string Email { get; init; } = string.Empty;

    [StringLength(100)]
    public string? FirstName { get; init; }

    [StringLength(100)]
    public string? LastName { get; init; }
}

public sealed record BookResponse(
    long Id,
    string Title,
    string Author,
    string? Isbn,
    string? Description,
    string? Publisher,
    short? PublicationYear,
    string? Genre,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt);

public sealed class BookWriteRequest
{
    [Required, StringLength(255, MinimumLength = 1)]
    public string Title { get; init; } = string.Empty;

    [Required, StringLength(255, MinimumLength = 1)]
    public string Author { get; init; } = string.Empty;

    [StringLength(17)]
    public string? Isbn { get; init; }

    public string? Description { get; init; }

    [StringLength(255)]
    public string? Publisher { get; init; }

    [Range(0, 9999)]
    public short? PublicationYear { get; init; }

    [StringLength(100)]
    public string? Genre { get; init; }
}

public sealed class PaginationQuery
{
    [Range(1, 100)]
    public int Limit { get; init; } = 100;

    [Range(0, int.MaxValue)]
    public int Offset { get; init; }
}
