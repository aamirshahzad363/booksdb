using BooksDb.Api.Data;
using BooksDb.Api.Models;
using BooksDb.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using System.IdentityModel.Tokens.Jwt;

namespace BooksDb.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(
    UserRepository users,
    PasswordService passwords,
    TokenService tokens) : ControllerBase
{
    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(
        RegisterRequest request,
        CancellationToken cancellationToken)
    {
        var profile = await users.RegisterAsync(request, passwords.Hash(request.Password), cancellationToken)
            ?? throw new InvalidOperationException("The registration procedure returned no user.");
        var issuedToken = tokens.CreateToken(profile);
        return Created("/api/users/me", new AuthResponse(profile, issuedToken.Token, issuedToken.ExpiresAt));
    }

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(
        LoginRequest request,
        CancellationToken cancellationToken)
    {
        var credentials = await users.FindForLoginAsync(request.Login, cancellationToken);
        var verification = passwords.Verify(credentials?.PasswordHash, request.Password);
        if (credentials is null || verification == PasswordVerificationResult.Failed)
        {
            return Unauthorized(new ProblemDetails
            {
                Status = StatusCodes.Status401Unauthorized,
                Title = "Invalid credentials",
                Detail = "The login or password is incorrect."
            });
        }

        var profile = new UserProfile(
            credentials.Id,
            credentials.Username,
            credentials.Email,
            credentials.FirstName,
            credentials.LastName,
            credentials.Role,
            credentials.MustChangePassword,
            credentials.CreatedAt,
            credentials.UpdatedAt);

        if (verification == PasswordVerificationResult.SuccessRehashNeeded)
        {
            var updated = await users.UpdatePasswordHashAsync(
                profile.Id,
                passwords.Hash(request.Password),
                cancellationToken);
            if (!updated)
            {
                return Unauthorized();
            }
        }

        if (profile.MustChangePassword)
        {
            return Ok(new AuthResponse(profile, string.Empty, DateTimeOffset.MinValue));
        }

        var issuedToken = tokens.CreateToken(profile);
        return Ok(new AuthResponse(profile, issuedToken.Token, issuedToken.ExpiresAt));
    }

    [AllowAnonymous]
    [HttpPost("/api/account/change-password")]
    public async Task<ActionResult<AuthResponse>> ChangePassword(
        PasswordChangeRequest request,
        CancellationToken cancellationToken)
    {
        var credentials = await users.FindForLoginAsync(request.Login, cancellationToken);
        if (credentials is null ||
            passwords.Verify(credentials.PasswordHash, request.CurrentPassword) == PasswordVerificationResult.Failed)
        {
            return Unauthorized(new ProblemDetails
            {
                Status = StatusCodes.Status401Unauthorized,
                Title = "Invalid credentials",
                Detail = "The login or current password is incorrect."
            });
        }

        if (!await users.ChangePasswordAsync(credentials.Id, passwords.Hash(request.NewPassword), cancellationToken))
        {
            return NotFound();
        }

        var profile = await users.GetByIdAsync(credentials.Id, cancellationToken);
        if (profile is null)
        {
            return NotFound();
        }

        var issuedToken = tokens.CreateToken(profile);
        return Ok(new AuthResponse(profile, issuedToken.Token, issuedToken.ExpiresAt));
    }

    [Authorize]
    [HttpPut("/api/account/password")]
    public async Task<ActionResult> ChangeOwnPassword(
        AuthenticatedPasswordChangeRequest request,
        CancellationToken cancellationToken)
    {
        var email = User.FindFirstValue(JwtRegisteredClaimNames.Email);
        if (string.IsNullOrWhiteSpace(email))
        {
            return Unauthorized();
        }

        var credentials = await users.FindForLoginAsync(email, cancellationToken);
        if (credentials is null ||
            passwords.Verify(credentials.PasswordHash, request.CurrentPassword) == PasswordVerificationResult.Failed)
        {
            return Unauthorized(new ProblemDetails
            {
                Status = StatusCodes.Status401Unauthorized,
                Title = "Invalid credentials",
                Detail = "The current password is incorrect."
            });
        }

        if (request.NewPassword == request.CurrentPassword)
        {
            return BadRequest(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Invalid password",
                Detail = "The new password must be different from the current password."
            });
        }

        if (!await users.ChangePasswordAsync(credentials.Id, passwords.Hash(request.NewPassword), cancellationToken))
        {
            return NotFound();
        }

        return NoContent();
    }

    [AllowAnonymous]
    [HttpOptions("register")]
    [HttpOptions("login")]
    public IActionResult Options()
    {
        Response.Headers["Allow"] = "POST, OPTIONS";
        return NoContent();
    }
}
