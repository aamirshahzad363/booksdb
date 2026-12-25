using BooksDb.Api.Data;
using BooksDb.Api.Models;
using BooksDb.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BooksDb.Api.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/users")]
public sealed class AdminUsersController(
    UserRepository users,
    PasswordService passwords) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AdminUserProfile>>> List(
        [FromQuery] string? search,
        CancellationToken cancellationToken)
    {
        if (!await IsCurrentAdminAsync(cancellationToken))
        {
            return Forbid();
        }
        return Ok(await users.ListAsync(search, cancellationToken));
    }

    [HttpPost]
    public async Task<ActionResult<AdminUserProfile>> Create(
        AdminCreateUserRequest request,
        CancellationToken cancellationToken)
    {
        if (!await IsCurrentAdminAsync(cancellationToken))
        {
            return Forbid();
        }
        var profile = await users.CreateAsync(request, passwords.Hash(request.Password), cancellationToken);
        return profile is null
            ? Problem(statusCode: StatusCodes.Status500InternalServerError, title: "Unable to create user")
            : Created($"/api/admin/users/{profile.Id}", profile);
    }

    [HttpPost("{id:long}/promote")]
    public async Task<ActionResult<AdminUserProfile>> Promote(
        long id,
        CancellationToken cancellationToken)
    {
        if (!await IsCurrentAdminAsync(cancellationToken))
        {
            return Forbid();
        }
        var profile = await users.PromoteAsync(id, cancellationToken);
        return profile is null ? NotFound() : Ok(profile);
    }

    [HttpPost("{id:long}/demote")]
    public async Task<ActionResult<AdminUserProfile>> Demote(
        long id,
        CancellationToken cancellationToken)
    {
        if (!await IsCurrentAdminAsync(cancellationToken))
        {
            return Forbid();
        }
        var profile = await users.DemoteAsync(id, cancellationToken);
        return profile is null ? NotFound() : Ok(profile);
    }

    [HttpOptions]
    [HttpOptions("{id:long}/promote")]
    [HttpOptions("{id:long}/demote")]
    public IActionResult Options()
    {
        Response.Headers["Allow"] = "GET, POST, OPTIONS";
        return NoContent();
    }

    private async Task<bool> IsCurrentAdminAsync(CancellationToken cancellationToken)
    {
        if (!long.TryParse(User.FindFirstValue("sub"), out var userId))
        {
            return false;
        }

        var profile = await users.GetByIdAsync(userId, cancellationToken);
        return profile?.Role == "Admin";
    }
}
