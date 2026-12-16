using System.Text.Json;
using BooksDb.Api.Data;
using BooksDb.Api.Models;
using BooksDb.Api.Utilities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BooksDb.Api.Controllers;

[ApiController]
[Route("api/books")]
public sealed class BooksController(BookRepository books) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<BookResponse>>> List(
        [FromQuery] PaginationQuery query,
        CancellationToken cancellationToken)
    {
        var result = await books.ListAsync(query.Limit, query.Offset, cancellationToken);
        return Ok(result);
    }

    [AllowAnonymous]
    [HttpHead]
    public async Task<IActionResult> HeadList(
        [FromQuery] PaginationQuery query,
        CancellationToken cancellationToken)
    {
        await books.ListAsync(query.Limit, query.Offset, cancellationToken);
        return Ok();
    }

    [AllowAnonymous]
    [HttpGet("{id:long}")]
    public async Task<ActionResult<BookResponse>> GetById(long id, CancellationToken cancellationToken)
    {
        var book = await books.GetByIdAsync(id, cancellationToken);
        return book is null ? NotFound() : Ok(book);
    }

    [AllowAnonymous]
    [HttpHead("{id:long}")]
    public async Task<IActionResult> HeadById(long id, CancellationToken cancellationToken) =>
        await books.GetByIdAsync(id, cancellationToken) is null ? NotFound() : Ok();

    [Authorize]
    [HttpPost]
    public async Task<ActionResult<BookResponse>> Create(
        BookWriteRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Title) || string.IsNullOrWhiteSpace(request.Author))
        {
            return BadRequest(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Invalid book",
                Detail = "Title and author must not be blank."
            });
        }

        var book = await books.CreateAsync(request, cancellationToken)
            ?? throw new InvalidOperationException("The book creation procedure returned no book.");
        return CreatedAtAction(nameof(GetById), new { id = book.Id }, book);
    }

    [Authorize]
    [HttpPut("{id:long}")]
    public async Task<ActionResult<BookResponse>> Replace(
        long id,
        BookWriteRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Title) || string.IsNullOrWhiteSpace(request.Author))
        {
            return BadRequest(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Invalid book",
                Detail = "Title and author must not be blank."
            });
        }

        var book = await books.ReplaceAsync(id, request, cancellationToken);
        return book is null ? NotFound() : Ok(book);
    }

    [Authorize]
    [HttpPatch("{id:long}")]
    public async Task<ActionResult<BookResponse>> Patch(
        long id,
        JsonElement patch,
        CancellationToken cancellationToken)
    {
        var errors = JsonPatchValidator.Validate(patch, new Dictionary<string, Func<JsonElement, string?>>
        {
            ["title"] = value => JsonPatchValidator.String(value, 255, required: true),
            ["author"] = value => JsonPatchValidator.String(value, 255, required: true),
            ["isbn"] = value => JsonPatchValidator.String(value, 17, allowNull: true),
            ["description"] = value => JsonPatchValidator.String(value, int.MaxValue, allowNull: true),
            ["publisher"] = value => JsonPatchValidator.String(value, 255, allowNull: true),
            ["publicationYear"] = JsonPatchValidator.PublicationYear,
            ["genre"] = value => JsonPatchValidator.String(value, 100, allowNull: true)
        });
        if (errors.Count > 0)
        {
            return BadRequest(new ValidationProblemDetails(errors));
        }

        var book = await books.PatchAsync(id, patch.GetRawText(), cancellationToken);
        return book is null ? NotFound() : Ok(book);
    }

    [Authorize]
    [HttpDelete("{id:long}")]
    public async Task<IActionResult> Delete(long id, CancellationToken cancellationToken) =>
        await books.DeleteAsync(id, cancellationToken) ? NoContent() : NotFound();

    [AllowAnonymous]
    [HttpOptions]
    public IActionResult OptionsCollection()
    {
        Response.Headers["Allow"] = "GET, HEAD, POST, OPTIONS";
        return NoContent();
    }

    [AllowAnonymous]
    [HttpOptions("{id:long}")]
    public IActionResult OptionsItem()
    {
        Response.Headers["Allow"] = "GET, HEAD, PUT, PATCH, DELETE, OPTIONS";
        return NoContent();
    }
}
