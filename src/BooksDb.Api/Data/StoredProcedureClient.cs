using System.Text.Json;
using Npgsql;

namespace BooksDb.Api.Data;

public sealed class StoredProcedureClient(NpgsqlDataSource dataSource)
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public async Task<JsonElement?> CallJsonAsync(
        string procedure,
        CancellationToken cancellationToken,
        params NpgsqlParameter[] parameters)
    {
        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);
        await using var command = connection.CreateCommand();
        command.CommandText =
            $"CALL {procedure}({string.Join(", ", parameters.Select(parameter => $"@{parameter.ParameterName}"))}, NULL)";
        command.Parameters.AddRange(parameters);

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken) || await reader.IsDBNullAsync(0, cancellationToken))
        {
            return null;
        }

        using var document = JsonDocument.Parse(reader.GetString(0));
        return document.RootElement.Clone();
    }

    public static T? Deserialize<T>(JsonElement? value)
    {
        if (value is null || value.Value.ValueKind is JsonValueKind.Null or JsonValueKind.Undefined)
        {
            return default;
        }

        return JsonSerializer.Deserialize<T>(value.Value.GetRawText(), JsonOptions);
    }
}
