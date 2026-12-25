using System.Text.Json;
using BooksDb.Api.Models;
using Npgsql;
using NpgsqlTypes;

namespace BooksDb.Api.Data;

public sealed class UserRepository(StoredProcedureClient procedures)
{
    public async Task<UserProfile?> RegisterAsync(
        RegisterRequest request,
        string passwordHash,
        CancellationToken cancellationToken)
    {
        var result = await procedures.CallJsonAsync(
            "public.api_users_register",
            cancellationToken,
            Parameter("p_username", NpgsqlDbType.Varchar, request.Username.Trim()),
            Parameter("p_email", NpgsqlDbType.Varchar, request.Email.Trim().ToLowerInvariant()),
            Parameter("p_password_hash", NpgsqlDbType.Text, passwordHash),
            Parameter("p_first_name", NpgsqlDbType.Varchar, Normalize(request.FirstName)),
            Parameter("p_last_name", NpgsqlDbType.Varchar, Normalize(request.LastName)));

        return StoredProcedureClient.Deserialize<UserProfile>(result);
    }

    public async Task<UserCredentials?> FindForLoginAsync(string login, CancellationToken cancellationToken)
    {
        var result = await procedures.CallJsonAsync(
            "public.api_users_find_for_login",
            cancellationToken,
            Parameter("p_login", NpgsqlDbType.Text, login.Trim()));

        return StoredProcedureClient.Deserialize<UserCredentials>(result);
    }

    public async Task<UserProfile?> GetByIdAsync(long id, CancellationToken cancellationToken)
    {
        var result = await procedures.CallJsonAsync(
            "public.api_users_get_by_id",
            cancellationToken,
            Parameter("p_id", NpgsqlDbType.Bigint, id));

        return StoredProcedureClient.Deserialize<UserProfile>(result);
    }

    public async Task<UserProfile?> UpdateProfileAsync(
        long id,
        UserProfilePutRequest request,
        CancellationToken cancellationToken)
    {
        var patch = JsonSerializer.Serialize(new
        {
            username = request.Username.Trim(),
            email = request.Email.Trim().ToLowerInvariant(),
            firstName = Normalize(request.FirstName),
            lastName = Normalize(request.LastName)
        });

        return await UpdateProfileAsync(id, patch, cancellationToken);
    }

    public async Task<UserProfile?> UpdateProfileAsync(
        long id,
        string patch,
        CancellationToken cancellationToken)
    {
        var result = await procedures.CallJsonAsync(
            "public.api_users_update_profile",
            cancellationToken,
            Parameter("p_id", NpgsqlDbType.Bigint, id),
            Parameter("p_patch", NpgsqlDbType.Jsonb, patch));

        return StoredProcedureClient.Deserialize<UserProfile>(result);
    }

    public async Task<bool> UpdatePasswordHashAsync(
        long id,
        string passwordHash,
        CancellationToken cancellationToken)
    {
        var result = await procedures.CallJsonAsync(
            "public.api_users_update_password_hash",
            cancellationToken,
            Parameter("p_id", NpgsqlDbType.Bigint, id),
            Parameter("p_password_hash", NpgsqlDbType.Text, passwordHash));

        return result?.GetProperty("updated").GetBoolean() ?? false;
    }

    public async Task<bool> ChangePasswordAsync(
        long id,
        string passwordHash,
        CancellationToken cancellationToken)
    {
        var result = await procedures.CallJsonAsync(
            "public.api_users_change_password",
            cancellationToken,
            Parameter("p_id", NpgsqlDbType.Bigint, id),
            Parameter("p_password_hash", NpgsqlDbType.Text, passwordHash));

        return result?.GetProperty("changed").GetBoolean() ?? false;
    }

    public async Task<IReadOnlyList<AdminUserProfile>> ListAsync(
        string? search,
        CancellationToken cancellationToken)
    {
        var result = await procedures.CallJsonAsync(
            "public.api_users_list",
            cancellationToken,
            Parameter("p_search", NpgsqlDbType.Text, search));

        return StoredProcedureClient.Deserialize<List<AdminUserProfile>>(result) ?? [];
    }

    public async Task<AdminUserProfile?> CreateAsync(
        AdminCreateUserRequest request,
        string passwordHash,
        CancellationToken cancellationToken)
    {
        var result = await procedures.CallJsonAsync(
            "public.api_users_admin_create",
            cancellationToken,
            Parameter("p_username", NpgsqlDbType.Varchar, request.Username.Trim()),
            Parameter("p_email", NpgsqlDbType.Varchar, request.Email.Trim().ToLowerInvariant()),
            Parameter("p_password_hash", NpgsqlDbType.Text, passwordHash),
            Parameter("p_first_name", NpgsqlDbType.Varchar, request.FirstName.Trim()),
            Parameter("p_last_name", NpgsqlDbType.Varchar, request.LastName.Trim()),
            Parameter("p_must_change_password", NpgsqlDbType.Boolean, request.MustChangePassword));

        return StoredProcedureClient.Deserialize<AdminUserProfile>(result);
    }

    public async Task<AdminUserProfile?> PromoteAsync(
        long id,
        CancellationToken cancellationToken)
    {
        var result = await procedures.CallJsonAsync(
            "public.api_users_promote",
            cancellationToken,
            Parameter("p_id", NpgsqlDbType.Bigint, id));

        return StoredProcedureClient.Deserialize<AdminUserProfile>(result);
    }

    public async Task<AdminUserProfile?> DemoteAsync(
        long id,
        CancellationToken cancellationToken)
    {
        var result = await procedures.CallJsonAsync(
            "public.api_users_demote",
            cancellationToken,
            Parameter("p_id", NpgsqlDbType.Bigint, id));

        return StoredProcedureClient.Deserialize<AdminUserProfile>(result);
    }

    public async Task<bool> DeleteAsync(long id, CancellationToken cancellationToken)
    {
        var result = await procedures.CallJsonAsync(
            "public.api_users_delete",
            cancellationToken,
            Parameter("p_id", NpgsqlDbType.Bigint, id));

        return result?.GetProperty("deleted").GetBoolean() ?? false;
    }

    private static NpgsqlParameter Parameter(string name, NpgsqlDbType type, object? value) =>
        new(name, type) { Value = value ?? DBNull.Value };

    private static string? Normalize(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
