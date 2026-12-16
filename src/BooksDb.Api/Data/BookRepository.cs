using BooksDb.Api.Models;
using Npgsql;
using NpgsqlTypes;

namespace BooksDb.Api.Data;

public sealed class BookRepository(StoredProcedureClient procedures)
{
    public async Task<IReadOnlyList<BookResponse>> ListAsync(
        int limit,
        int offset,
        CancellationToken cancellationToken)
    {
        var result = await procedures.CallJsonAsync(
            "public.api_books_list",
            cancellationToken,
            Parameter("p_limit", NpgsqlDbType.Integer, limit),
            Parameter("p_offset", NpgsqlDbType.Integer, offset));

        return result is null
            ? []
            : StoredProcedureClient.Deserialize<List<BookResponse>>(result) ?? [];
    }

    public async Task<BookResponse?> GetByIdAsync(long id, CancellationToken cancellationToken)
    {
        var result = await procedures.CallJsonAsync(
            "public.api_books_get_by_id",
            cancellationToken,
            Parameter("p_id", NpgsqlDbType.Bigint, id));

        return StoredProcedureClient.Deserialize<BookResponse>(result);
    }

    public async Task<BookResponse?> CreateAsync(BookWriteRequest request, CancellationToken cancellationToken)
    {
        var result = await procedures.CallJsonAsync(
            "public.api_books_create",
            cancellationToken,
            Parameter("p_title", NpgsqlDbType.Varchar, request.Title.Trim()),
            Parameter("p_author", NpgsqlDbType.Varchar, request.Author.Trim()),
            Parameter("p_isbn", NpgsqlDbType.Varchar, Normalize(request.Isbn)),
            Parameter("p_description", NpgsqlDbType.Text, Normalize(request.Description)),
            Parameter("p_publisher", NpgsqlDbType.Varchar, Normalize(request.Publisher)),
            Parameter("p_publication_year", NpgsqlDbType.Smallint, request.PublicationYear),
            Parameter("p_genre", NpgsqlDbType.Varchar, Normalize(request.Genre)));

        return StoredProcedureClient.Deserialize<BookResponse>(result);
    }

    public async Task<BookResponse?> ReplaceAsync(
        long id,
        BookWriteRequest request,
        CancellationToken cancellationToken)
    {
        var result = await procedures.CallJsonAsync(
            "public.api_books_replace",
            cancellationToken,
            Parameter("p_id", NpgsqlDbType.Bigint, id),
            Parameter("p_title", NpgsqlDbType.Varchar, request.Title.Trim()),
            Parameter("p_author", NpgsqlDbType.Varchar, request.Author.Trim()),
            Parameter("p_isbn", NpgsqlDbType.Varchar, Normalize(request.Isbn)),
            Parameter("p_description", NpgsqlDbType.Text, Normalize(request.Description)),
            Parameter("p_publisher", NpgsqlDbType.Varchar, Normalize(request.Publisher)),
            Parameter("p_publication_year", NpgsqlDbType.Smallint, request.PublicationYear),
            Parameter("p_genre", NpgsqlDbType.Varchar, Normalize(request.Genre)));

        return StoredProcedureClient.Deserialize<BookResponse>(result);
    }

    public async Task<BookResponse?> PatchAsync(
        long id,
        string patch,
        CancellationToken cancellationToken)
    {
        var result = await procedures.CallJsonAsync(
            "public.api_books_patch",
            cancellationToken,
            Parameter("p_id", NpgsqlDbType.Bigint, id),
            Parameter("p_patch", NpgsqlDbType.Jsonb, patch));

        return StoredProcedureClient.Deserialize<BookResponse>(result);
    }

    public async Task<bool> DeleteAsync(long id, CancellationToken cancellationToken)
    {
        var result = await procedures.CallJsonAsync(
            "public.api_books_delete",
            cancellationToken,
            Parameter("p_id", NpgsqlDbType.Bigint, id));

        return result?.GetProperty("deleted").GetBoolean() ?? false;
    }

    private static NpgsqlParameter Parameter(string name, NpgsqlDbType type, object? value) =>
        new(name, type) { Value = value ?? DBNull.Value };

    private static string? Normalize(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
