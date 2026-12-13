using CajunLyrics.Api.Middleware;
using FluentAssertions;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;

namespace CajunLyrics.Tests.Unit;

[TestFixture]
[Category("Api")]
public class WhenUsingApiKeyMiddleware
{
    private const string ExpectedKey = "test-api-key";

    private static async Task<(int StatusCode, bool NextCalled, string Body)> InvokeAsync(
        string path,
        string? providedKey,
        string? configuredKey = ExpectedKey)
    {
        var nextCalled = false;
        RequestDelegate next = _ =>
        {
            nextCalled = true;
            return Task.CompletedTask;
        };
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ApiKey:Value"] = configuredKey
            })
            .Build();
        var middleware = new ApiKeyMiddleware(next, configuration);

        var context = new DefaultHttpContext();
        context.Request.Path = path;
        context.Request.Method = HttpMethods.Get;
        if (providedKey is not null)
        {
            context.Request.Headers[ApiKeyMiddleware.HeaderName] = providedKey;
        }
        context.Response.Body = new MemoryStream();

        await middleware.InvokeAsync(context);

        context.Response.Body.Seek(0, SeekOrigin.Begin);
        var body = await new StreamReader(context.Response.Body).ReadToEndAsync();
        return (context.Response.StatusCode, nextCalled, body);
    }

    [Test]
    public async Task ShouldPassThroughNonApiPathsWithoutCheckingTheKey()
    {
        var (statusCode, nextCalled, _) = await InvokeAsync("/health", providedKey: null);

        nextCalled.Should().BeTrue();
        statusCode.Should().NotBe(StatusCodes.Status401Unauthorized);
    }

    [Test]
    public async Task ShouldPassThroughSpaFallbackWithoutCheckingTheKey()
    {
        var (statusCode, nextCalled, _) = await InvokeAsync("/some/spa/route", providedKey: null);

        nextCalled.Should().BeTrue();
        statusCode.Should().NotBe(StatusCodes.Status401Unauthorized);
    }

    [Test]
    public async Task ShouldRejectApiRequestsWithoutTheHeader()
    {
        var (statusCode, nextCalled, _) = await InvokeAsync("/api/Lyrics/lyric", providedKey: null);

        statusCode.Should().Be(StatusCodes.Status401Unauthorized);
        nextCalled.Should().BeFalse();
    }

    [Test]
    public async Task ShouldRejectApiRequestsWithTheWrongKey()
    {
        var (statusCode, nextCalled, _) = await InvokeAsync("/api/Lyrics/lyric", providedKey: "wrong-key");

        statusCode.Should().Be(StatusCodes.Status401Unauthorized);
        nextCalled.Should().BeFalse();
    }

    [Test]
    public async Task ShouldRejectApiRequestsWhenNoKeyIsConfigured()
    {
        var (statusCode, nextCalled, _) = await InvokeAsync(
            "/api/Lyrics/lyric", providedKey: ExpectedKey, configuredKey: "");

        statusCode.Should().Be(StatusCodes.Status401Unauthorized);
        nextCalled.Should().BeFalse();
    }

    [Test]
    public async Task ShouldPassApiRequestsWithTheCorrectKey()
    {
        var (statusCode, nextCalled, _) = await InvokeAsync("/api/Lyrics/lyric", providedKey: ExpectedKey);

        nextCalled.Should().BeTrue();
        statusCode.Should().NotBe(StatusCodes.Status401Unauthorized);
    }

    [Test]
    public async Task ShouldMatchTheApiSegmentCaseInsensitively()
    {
        var (statusCode, nextCalled, _) = await InvokeAsync("/API/Lyrics/lyric", providedKey: null);

        statusCode.Should().Be(StatusCodes.Status401Unauthorized);
        nextCalled.Should().BeFalse();
    }

    [Test]
    public async Task ShouldNotTreatApiPrefixLookalikesAsApiPaths()
    {
        var (statusCode, nextCalled, _) = await InvokeAsync("/apix/Lyrics/lyric", providedKey: null);

        nextCalled.Should().BeTrue();
        statusCode.Should().NotBe(StatusCodes.Status401Unauthorized);
    }

    [Test]
    public async Task ShouldWriteASmallBodyOnRejection()
    {
        var (_, _, body) = await InvokeAsync("/api/Lyrics/lyric", providedKey: null);

        body.Should().NotBeNullOrWhiteSpace();
        body.Length.Should().BeLessThan(200);
    }
}
