namespace CajunLyrics.Api;

/// <summary>
/// Named rate-limit policies applied to controller actions via
/// <see cref="Microsoft.AspNetCore.RateLimiting.EnableRateLimitingAttribute"/>.
/// Each policy partitions by client IP, so limits are per caller.
/// </summary>
public static class RateLimitPolicies
{
    /// <summary>GET /api/Lyrics/lyric — 60 requests per minute per IP.</summary>
    public const string Lyric = "lyric";

    /// <summary>GET /api/Lyrics/search — 30 requests per minute per IP.</summary>
    public const string Search = "search";
}
