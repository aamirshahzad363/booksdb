using System.Text.Json;

namespace BooksDb.Api.Utilities;

public static class JsonPatchValidator
{
    public static Dictionary<string, string[]> Validate(
        JsonElement patch,
        IReadOnlyDictionary<string, Func<JsonElement, string?>> fieldValidators)
    {
        var errors = new Dictionary<string, string[]>();
        if (patch.ValueKind != JsonValueKind.Object)
        {
            errors["body"] = ["A JSON object is required."];
            return errors;
        }

        if (!patch.EnumerateObject().Any())
        {
            errors["body"] = ["At least one field is required."];
            return errors;
        }

        foreach (var property in patch.EnumerateObject())
        {
            if (!fieldValidators.TryGetValue(property.Name, out var validate))
            {
                errors[property.Name] = ["This field cannot be updated."];
                continue;
            }

            var error = validate(property.Value);
            if (error is not null)
            {
                errors[property.Name] = [error];
            }
        }

        return errors;
    }

    public static string? String(
        JsonElement value,
        int maxLength,
        bool required = false,
        bool allowNull = false)
    {
        if (value.ValueKind == JsonValueKind.Null && allowNull)
        {
            return null;
        }

        if (value.ValueKind != JsonValueKind.String)
        {
            return required ? "A non-empty string is required." : "A string or null value is required.";
        }

        var text = value.GetString();
        if (string.IsNullOrWhiteSpace(text))
        {
            return required ? "A non-empty string is required." : null;
        }

        return text.Length <= maxLength ? null : $"Must be at most {maxLength} characters.";
    }

    public static string? Email(JsonElement value)
    {
        var error = String(value, 254, required: true);
        if (error is not null)
        {
            return error;
        }

        return new System.ComponentModel.DataAnnotations.EmailAddressAttribute()
            .IsValid(value.GetString())
            ? null
            : "A valid email address is required.";
    }

    public static string? PublicationYear(JsonElement value)
    {
        if (value.ValueKind == JsonValueKind.Null)
        {
            return null;
        }

        return value.ValueKind == JsonValueKind.Number &&
               value.TryGetInt16(out var year) &&
               year is >= 0 and <= 9999
            ? null
            : "A year between 0 and 9999, or null, is required.";
    }
}
