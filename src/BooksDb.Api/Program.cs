using System.Text;
using BooksDb.Api.Data;
using BooksDb.Api.Errors;
using BooksDb.Api.Models;
using BooksDb.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("BooksDb")
    ?? throw new InvalidOperationException("ConnectionStrings:BooksDb must be configured.");
var jwtSigningKey = builder.Configuration["Jwt:SigningKey"]
    ?? throw new InvalidOperationException("Jwt:SigningKey must be configured.");
if (Encoding.UTF8.GetByteCount(jwtSigningKey) < 32)
{
    throw new InvalidOperationException("Jwt:SigningKey must be at least 32 bytes.");
}

var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "BooksDb.Api";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "BooksDb.Api";
var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSigningKey));

builder.Services.AddControllers();
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()));
builder.Services.AddSingleton(NpgsqlDataSource.Create(connectionString));
builder.Services.AddScoped<StoredProcedureClient>();
builder.Services.AddScoped<UserRepository>();
builder.Services.AddScoped<BookRepository>();
builder.Services.AddSingleton<IPasswordHasher<UserAccount>, PasswordHasher<UserAccount>>();
builder.Services.AddSingleton(serviceProvider =>
    new PasswordService(serviceProvider.GetRequiredService<IPasswordHasher<UserAccount>>()));
builder.Services.AddSingleton(new TokenService(signingKey, jwtIssuer, jwtAudience));
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,
            ValidateAudience = true,
            ValidAudience = jwtAudience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = signingKey,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30)
        };
    });
builder.Services.AddAuthorization();
builder.Services.AddExceptionHandler<DatabaseExceptionHandler>();
builder.Services.AddProblemDetails();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var dataSource = scope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();
    var passwordService = scope.ServiceProvider.GetRequiredService<PasswordService>();
    await using var connection = await dataSource.OpenConnectionAsync();
    await using (var find = connection.CreateCommand())
    {
        find.CommandText =
            """
            SELECT id, username, role, must_change_password
            FROM public.users
            WHERE lower(username) = 'admin'
               OR lower(email) = 'aamirshahzadasif@msn.com'
            LIMIT 1
            """;
        await using var reader = await find.ExecuteReaderAsync();
        if (await reader.ReadAsync())
        {
            var id = reader.GetInt64(0);
            var username = reader.GetString(1);
            var role = reader.GetString(2);
            var mustChange = reader.GetBoolean(3);
            await reader.CloseAsync();

            if (!string.Equals(username, "admin", StringComparison.OrdinalIgnoreCase) ||
                !string.Equals(role, "Admin", StringComparison.OrdinalIgnoreCase))
            {
                await using var promote = connection.CreateCommand();
                promote.CommandText =
                    """
                    UPDATE public.users
                    SET username = 'admin',
                        email = 'aamirshahzadasif@msn.com',
                        password_hash = @passwordHash,
                        role = 'Admin',
                        must_change_password = true,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = @id
                    """;
                promote.Parameters.AddWithValue("passwordHash", passwordService.Hash("admiPass"));
                promote.Parameters.AddWithValue("id", id);
                await promote.ExecuteNonQueryAsync();
            }
            else if (mustChange)
            {
                await using var ensurePassword = connection.CreateCommand();
                ensurePassword.CommandText =
                    """
                    UPDATE public.users
                    SET email = 'aamirshahzadasif@msn.com',
                        password_hash = @passwordHash,
                        must_change_password = true,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = @id
                    """;
                ensurePassword.Parameters.AddWithValue("id", id);
                ensurePassword.Parameters.AddWithValue("passwordHash", passwordService.Hash("admiPass"));
                await ensurePassword.ExecuteNonQueryAsync();
            }
        }
        else
        {
            await reader.CloseAsync();
            await using var insert = connection.CreateCommand();
            insert.CommandText =
                """
                INSERT INTO public.users
                    (username, email, password_hash, role, must_change_password)
                VALUES ('admin', 'aamirshahzadasif@msn.com', @passwordHash, 'Admin', true)
                """;
            insert.Parameters.AddWithValue("passwordHash", passwordService.Hash("admiPass"));
            await insert.ExecuteNonQueryAsync();
        }
    }
}

app.UseExceptionHandler();
app.UseHttpsRedirection();
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapGet("/health", () => Results.Ok(new { status = "ok" })).AllowAnonymous();

app.Run();

public partial class Program
{
}
