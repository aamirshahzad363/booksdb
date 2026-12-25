using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using BooksDb.Api.Models;
using Microsoft.IdentityModel.Tokens;

namespace BooksDb.Api.Services;

public sealed class TokenService(SymmetricSecurityKey signingKey, string issuer, string audience)
{
    private static readonly TimeSpan TokenLifetime = TimeSpan.FromMinutes(15);

    public (string Token, DateTimeOffset ExpiresAt) CreateToken(UserProfile user)
    {
        var expiresAt = DateTimeOffset.UtcNow.Add(TokenLifetime);
        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new Claim(JwtRegisteredClaimNames.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role)
        };
        var credentials = new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            issuer,
            audience,
            claims,
            notBefore: DateTime.UtcNow,
            expires: expiresAt.UtcDateTime,
            signingCredentials: credentials);

        return (new JwtSecurityTokenHandler().WriteToken(token), expiresAt);
    }
}
