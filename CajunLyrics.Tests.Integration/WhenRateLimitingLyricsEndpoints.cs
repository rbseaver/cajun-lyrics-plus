using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;

namespace CajunLyrics.Tests.Integration;

/// <summary>
/// Per-IP fixed-window limits on the two upstream-calling endpoints:
/// <c>/api/Lyrics/lyric</c> allows 60 requests/minute and
/// <c>/api/Lyrics/search</c> allows 30. Requests past the limit get a 429 with
/// a Retry-After hint; everything else (health probe, translation, other API
/// paths) is untouched.
/// </summary>
[TestFixture]
[Category("Integration")]
[NonParallelizable]
public class WhenRateLimitingLyricsEndpoints
{
    private const int LyricPermitLimit = 60;
    private const int SearchPermitLimit = 30;

    private HttpClient client = null!;
    private WebApplicationFactory<Program> rateLimitedFactory = null!;

    [OneTimeSetUp]
    public void OneTimeSetUp()
    {
        // A dedicated factory gets a fresh DI container — and therefore a fresh
        // rate limiter — so exhausting a partition here cannot leak into the
        // shared LocalUpstream.Factory used by the other fixtures.
        rateLimitedFactory = LocalUpstream.Factory.WithWebHostBuilder(_ => { });
        client = rateLimitedFactory.CreateClient();
        client.DefaultRequestHeaders.Add("X-Api-Key", LocalUpstream.ApiKey);
    }

    [OneTimeTearDown]
    public void OneTimeTearDown()
    {
        client.Dispose();
        rateLimitedFactory.Dispose();
    }

    [Test]
    public async Task ShouldRejectLyricRequestsPastThePerMinuteLimit()
    {
        // Bare requests still consume permits: the rate limiter runs before
        // model validation, so these answer 400 until the window fills.
        for (var i = 0; i < LyricPermitLimit; i++)
        {
            var response = await client.GetAsync("/api/Lyrics/lyric");
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        }

        var limited = await client.GetAsync("/api/Lyrics/lyric");

        limited.StatusCode.Should().Be(HttpStatusCode.TooManyRequests);
        limited.Headers.RetryAfter.Should().NotBeNull("clients need a hint for when to retry");
    }

    [Test]
    public async Task ShouldRejectSearchRequestsPastThePerMinuteLimit()
    {
        for (var i = 0; i < SearchPermitLimit; i++)
        {
            var response = await client.GetAsync("/api/Lyrics/search");
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        }

        var limited = await client.GetAsync("/api/Lyrics/search");

        limited.StatusCode.Should().Be(HttpStatusCode.TooManyRequests);
        limited.Headers.RetryAfter.Should().NotBeNull();
    }

    [Test]
    public async Task ShouldPartitionRateLimitsByForwardedClientIp()
    {
        // Behind the hosting proxy RemoteIpAddress is the proxy's address;
        // X-Forwarded-For carries the real client IP and must drive the
        // partition, or every visitor would share one bucket.
        using var firstIp = CreateClientForIp("203.0.113.1");
        using var secondIp = CreateClientForIp("203.0.113.2");

        for (var i = 0; i < LyricPermitLimit; i++)
        {
            await firstIp.GetAsync("/api/Lyrics/lyric");
        }

        var exhausted = await firstIp.GetAsync("/api/Lyrics/lyric");
        exhausted.StatusCode.Should().Be(HttpStatusCode.TooManyRequests);

        var otherIp = await secondIp.GetAsync("/api/Lyrics/lyric");
        otherIp.StatusCode.Should().Be(HttpStatusCode.BadRequest,
            "a different client IP gets its own fresh window");
    }

    [Test]
    public async Task ShouldNotConsumeRateLimitPermitsOnRejectedKeys()
    {
        // The API-key middleware runs before the rate limiter, so rejected
        // requests must not burn permits. A dedicated forwarded IP keeps this
        // off the shared "unknown" partition the exhaustion test consumes.
        using var keyless = rateLimitedFactory.CreateClient();
        keyless.DefaultRequestHeaders.Add("X-Forwarded-For", "203.0.113.3");
        using var keyed = CreateClientForIp("203.0.113.3");

        for (var i = 0; i < LyricPermitLimit + 10; i++)
        {
            var rejected = await keyless.GetAsync("/api/Lyrics/lyric");
            rejected.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        }

        var response = await keyed.GetAsync("/api/Lyrics/lyric");
        response.StatusCode.Should().Be(HttpStatusCode.BadRequest,
            "keyless 401s ran first and must not have consumed the window");
    }

    [Test]
    public async Task ShouldNotRateLimitTheHealthProbe()
    {
        var response = await client.GetAsync("/health");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Test]
    public async Task ShouldNotRateLimitTranslationRequests()
    {
        // Translation has its own upstream handling and no permit limit; with
        // no DeepL key configured it answers 503, which still proves it was
        // not throttled.
        var response = await client.PostAsJsonAsync(
            "/api/Translation/translate",
            new { text = "Bonjour" });

        response.StatusCode.Should().NotBe(HttpStatusCode.TooManyRequests);
    }

    private HttpClient CreateClientForIp(string ip)
    {
        var ipClient = rateLimitedFactory.CreateClient();
        ipClient.DefaultRequestHeaders.Add("X-Api-Key", LocalUpstream.ApiKey);
        ipClient.DefaultRequestHeaders.Add("X-Forwarded-For", ip);
        return ipClient;
    }
}
