using System.Net;
using System.Net.Http.Json;
using CajunLyrics.Api.Middleware;
using FluentAssertions;

namespace CajunLyrics.Tests.Integration;

/// <summary>
/// The API-key middleware guards every <c>/api/*</c> path; the health probe,
/// static SPA files and the fallback are deliberately exempt so container
/// probes and the browser keep working without a key.
/// </summary>
[TestFixture]
[Category("Integration")]
[NonParallelizable]
public class WhenGuardingApiRequests
{
    private HttpClient client = null!;

    [OneTimeSetUp]
    public void OneTimeSetUp()
    {
        // Deliberately no X-Api-Key header: this client is the untrusted caller.
        client = LocalUpstream.Factory.CreateClient();
    }

    [OneTimeTearDown]
    public void OneTimeTearDown()
    {
        client.Dispose();
    }

    [Test]
    public async Task ShouldRejectApiRequestsWithoutAKey()
    {
        var response = await client.GetAsync("/api/Lyrics/lyric?artist=feufollet&title=Blues%20de%20Dix%20Ans");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Test]
    public async Task ShouldRejectApiRequestsWithTheWrongKey()
    {
        using var wrongKeyClient = LocalUpstream.Factory.CreateClient();
        wrongKeyClient.DefaultRequestHeaders.Add(ApiKeyMiddleware.HeaderName, "not-the-key");

        var response = await wrongKeyClient.GetAsync("/api/Lyrics/lyric?artist=feufollet&title=Blues%20de%20Dix%20Ans");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Test]
    public async Task ShouldRejectTranslationRequestsWithoutAKey()
    {
        var response = await client.PostAsJsonAsync(
            "/api/Translation/translate",
            new { text = "Bonjour" });

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized,
            "the middleware guards the whole /api surface, translation included");
    }

    [Test]
    public async Task ShouldNotRequireAKeyForTheHealthProbe()
    {
        var response = await client.GetAsync("/health");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Test]
    public async Task ShouldNotRequireAKeyForSpaRoutes()
    {
        var response = await client.GetAsync("/changelog");

        response.StatusCode.Should().NotBe(HttpStatusCode.Unauthorized,
            "the SPA fallback must stay reachable without a key");
    }

    [Test]
    public async Task ShouldServeApiRequestsWithTheCorrectKey()
    {
        using var keyedClient = LocalUpstream.Factory.CreateClient();
        keyedClient.DefaultRequestHeaders.Add(ApiKeyMiddleware.HeaderName, LocalUpstream.ApiKey);

        var response = await keyedClient.GetAsync("/api/Lyrics/lyric?artist=feufollet&title=Blues%20de%20Dix%20Ans");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }
}
