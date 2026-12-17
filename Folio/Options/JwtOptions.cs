
namespace Folio.Options;

public class JwtOptions
{
    public const string SectionName = "Jwt";

    public string Issuer { get; set; } = string.Empty;

    public string Audience { get; set; } = string.Empty;

    public string SecretKey { get; set; } = string.Empty;

    public int AccessTokenMinutes { get; set; } = 10;

    public int RefreshTokenInactivityDays { get; set; } = 60;

    public int RefreshTokenAbsoluteDays { get; set; } = 60;
}
