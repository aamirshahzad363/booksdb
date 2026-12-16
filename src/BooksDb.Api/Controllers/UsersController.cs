using System.Security.Claims;
using System.Text.Json;
using BooksDb.Api.Data;
using BooksDb.Api.Models;
using BooksDb.Api.Utilities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BooksDb.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/users")]
public sealed class UsersController(UserRepository users) : ControllerBase
{
    [HttpGet("me")]
    public async Task<ActionResult<UserProfile>> GetMe(CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var profile = await users.GetByIdAsync(userId, cancellationToken);
        return profile is null ? NotFound() : Ok(profile);
    }

    [HttpHead("me")]
    public async Task<IActionResult> HeadMe(CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        return await users.GetByIdAsync(userId, cancellationToken) is null ? NotFound() : Ok();
    }

    [HttpPut("me")]
    public async Task<ActionResult<UserProfile>> PutMe(
        UserProfilePutRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        if (string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.Email))
        {
            return BadRequest(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Invalid profile",
                Detail = "Username and email must not be blank."
            });
        }

        var profile = await users.UpdateProfileAsync(userId, request, cancellationToken);
        return profile is null ? NotFound() : Ok(profile);
    }

    [HttpPatch("me")]
    public async Task<ActionResult<UserProfile>> PatchMe(
        JsonElement patch,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var errors = JsonPatchValidator.Validate(patch, new Dictionary<string, Func<JsonElement, string?>>
        {
            ["username"] = value => JsonPatchValidator.String(value, 50, required: true),
            ["email"] = JsonPatchValidator.Email,
            ["firstName"] = value => JsonPatchValidator.String(value, 100, allowNull: true),
            ["lastName"] = value => JsonPatchValidator.String(value, 100, allowNull: true)
        });
        if (errors.Count > 0)
        {
            return BadRequest(new ValidationProblemDetails(errors));
        }

        var profile = await users.UpdateProfileAsync(userId, patch.GetRawText(), cancellationToken);
        return profile is null ? NotFound() : Ok(profile);
    }

    [HttpDelete("me")]
    public async Task<IActionResult> DeleteMe(CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        return await users.DeleteAsync(userId, cancellationToken) ? NoContent() : NotFound();
    }

    [HttpOptions("me")]
    public IActionResult Options()
    {
        Response.Headers["Allow"] = "GET, HEAD, PUT, PATCH, DELETE, OPTIONS";
        return NoContent();
    }

    private bool TryGetUserId(out long userId) =>
        long.TryParse(User.FindFirstValue("sub"), out userId);
}
