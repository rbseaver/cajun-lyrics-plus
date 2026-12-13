using CajunLyrics.Api.Middleware;
using CajunLyrics.Lib.Configuration;
using CajunLyrics.Lib.Http;
using CajunLyrics.Lib.Services;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;
using Scalar.AspNetCore;
using System.Threading.RateLimiting;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers();

// Per-IP fixed-window limits on the two endpoints that fan out to the
// upstream CajunLyrics API, which rate-limits at roughly 6 requests per
// 10 seconds. Policies are opt-in per action via [EnableRateLimiting];
// rejected requests get a 429 with a Retry-After hint.
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = async (context, cancellationToken) =>
    {
        if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
        {
            context.HttpContext.Response.Headers.RetryAfter =
                ((int)Math.Ceiling(retryAfter.TotalSeconds)).ToString();
        }

        context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
        await context.HttpContext.Response.WriteAsync("Rate limit exceeded. Try again later.", cancellationToken);
    };

    options.AddPolicy(CajunLyrics.Api.RateLimitPolicies.Lyric, httpContext => RateLimitPartition.GetFixedWindowLimiter(
        GetPartitionKey(httpContext),
        _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 60,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0
        }));

    options.AddPolicy(CajunLyrics.Api.RateLimitPolicies.Search, httpContext => RateLimitPartition.GetFixedWindowLimiter(
        GetPartitionKey(httpContext),
        _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 30,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0
        }));
});

static string GetPartitionKey(HttpContext httpContext) =>
    httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";

// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

// Allow the React dev server to call the API directly during development
builder.Services.AddCors(options =>
{
    options.AddPolicy("ReactDevServer", policy =>
    {
        policy.WithOrigins("http://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});
// Register HttpClientOptions as configuration management for ILyricsClient
builder.Services.Configure<HttpClientOptions>(builder.Configuration.GetSection("HttpClient"));
builder.Services.Configure<DeepLOptions>(options =>
{
    options.ApiKey = builder.Configuration["DEEPL_API_KEY"];
});

builder.Services.AddHttpClient(nameof(CajunLyricsClient), (sp, client) =>
{
    var options = sp.GetRequiredService<IOptions<HttpClientOptions>>().Value;
    client.BaseAddress = options.BaseAddress;
    client.DefaultRequestHeaders.UserAgent.ParseAdd("CajunLyrics.Api/1.0");
});

builder.Services.AddScoped<ILyricsService, CajunLyricsService>();
builder.Services.AddScoped<ILyricsClient, CajunLyricsClient>();
builder.Services.AddHttpClient<ITranslationService, DeepLTranslationService>(client =>
{
    client.BaseAddress = new Uri("https://api-free.deepl.com");
    client.Timeout = TimeSpan.FromSeconds(15);
});

// Probe endpoint for container hosts; kept as a self-check so a flaky
// upstream never causes the platform to restart-loop the app.
builder.Services.AddHealthChecks();

var app = builder.Build();

// The app always runs behind a TLS-terminating proxy (Render, or a local
// reverse proxy), so RemoteIpAddress is the proxy's address unless we honor
// X-Forwarded-For. The rate limiter partitions by client IP — without this,
// every visitor would share the proxy's single bucket. Clearing the known
// networks/proxies trusts the header from any peer; acceptable here because
// the container is only reachable through the hosting proxy anyway.
var forwardedHeadersOptions = new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor
};
forwardedHeadersOptions.KnownIPNetworks.Clear();
forwardedHeadersOptions.KnownProxies.Clear();
app.UseForwardedHeaders(forwardedHeadersOptions);

// Only Development gets HTTP→HTTPS redirection. In every other environment the
// app runs behind a proxy that terminates TLS, and redirecting here would fight it.
if (app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/openapi/v1.json", "CajunLyrics API v1");
    });
    app.MapScalarApiReference();
    app.MapGet("/", () => Results.Redirect("/scalar/v1"));
    app.UseCors("ReactDevServer");
}

app.UseStaticFiles();

// Guards every /api/* path; static files, the health probe and the SPA
// fallback above/below stay reachable without a key.
app.UseMiddleware<ApiKeyMiddleware>();
app.UseRateLimiter();
app.UseAuthorization();

app.MapHealthChecks("/health");
app.MapControllers();
app.MapFallbackToFile("index.html");

app.Run();

public partial class Program { }
