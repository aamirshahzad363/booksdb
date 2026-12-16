using System.Text.Json;
using BooksDb.Api.Utilities;

namespace BooksDb.Api.Tests;

public sealed class JsonPatchValidatorTests
{
    [Fact]
    public void Rejects_unknown_fields()
    {
        using var patch = JsonDocument.Parse("""{"isAdmin":true}""");

        var errors = JsonPatchValidator.Validate(
            patch.RootElement,
            new Dictionary<string, Func<JsonElement, string?>>
            {
                ["firstName"] = value => JsonPatchValidator.String(value, 100, allowNull: true)
            });

        Assert.Contains("isAdmin", errors.Keys);
    }

    [Fact]
    public void Rejects_a_patch_that_is_not_an_object()
    {
        using var patch = JsonDocument.Parse("""["title"]""");

        var errors = JsonPatchValidator.Validate(
            patch.RootElement,
            new Dictionary<string, Func<JsonElement, string?>>());

        Assert.Contains("body", errors.Keys);
    }

    [Fact]
    public void Rejects_a_publication_year_outside_the_supported_range()
    {
        using var patch = JsonDocument.Parse("""{"publicationYear":10000}""");

        var errors = JsonPatchValidator.Validate(
            patch.RootElement,
            new Dictionary<string, Func<JsonElement, string?>>
            {
                ["publicationYear"] = JsonPatchValidator.PublicationYear
            });

        Assert.Contains("publicationYear", errors.Keys);
    }
}
