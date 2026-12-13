using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Configuration;

namespace CajunLyrics.Api.Middleware;

/// <summary>
/// Requires the <see cref="HeaderName"/> header on every <c>/api/*</c> request.
/// The expected value comes from <c>ApiKey:Value</c>, falling back to the
/// <c>API_KEY</c> environment variable; when neither is set every API request
/// is rejected, so a deployment that forgets the key fails closed instead of
/// silently serving the upstream proxy
/// to anyone. Non-API paths (health probe, static SPA files, fallback) pass
/// through untouched.
/// </summary>
public sealed class ApiKeyMiddleware
{
    public const string HeaderName = "X-Api-Key";

    private static readonly PathString ApiPath = new("/api");

    private readonly RequestDelegate next;
    private readonly byte[] expectedKeyBytes;

    public ApiKeyMiddleware(RequestDelegate next, IConfiguration configuration)
    {
        this.next = next;

        // ApiKey:Value wins; API_KEY is the plain-env-var fallback so hosts
        // like Render only need one variable (which also becomes the VITE_API_KEY
        // build arg — see the Dockerfile).
        var configured = configuration["ApiKey:Value"];
        if (string.IsNullOrEmpty(configured))
        {
            configured = configuration["API_KEY"];
        }

        expectedKeyBytes = Encoding.UTF8.GetBytes(configured ?? string.Empty);
    }

    public async Task InvokeAsync(HttpContext context)
    {
        if (!context.Request.Path.StartsWithSegments(ApiPath, StringComparison.OrdinalIgnoreCase))
        {
            await next(context);
            return;
        }

        if (!TryGetProvidedKey(context, out var providedKeyBytes)
            || !CryptographicOperations.FixedTimeEquals(providedKeyBytes, expectedKeyBytes))
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await context.Response.WriteAsync("Missing or invalid API key.");
            return;
        }

        await next(context);
    }

    private static bool TryGetProvidedKey(HttpContext context, out byte[] keyBytes)
    {
        keyBytes = [];
        if (!context.Request.Headers.TryGetValue(HeaderName, out var values))
        {
            return false;
        }

        var value = values.ToString();
        if (string.IsNullOrEmpty(value))
        {
            return false;
        }

        keyBytes = Encoding.UTF8.GetBytes(value);
        return true;
    }
}
