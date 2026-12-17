
namespace Folio.Models;

public class RefreshToken
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    // SHA-256 hash of the actual refresh token.
    public string TokenHash { get; set; } = string.Empty;

    // Tokens from the same login session share a family ID.
    public Guid FamilyId { get; set; }

    public DateTimeOffset CreatedAt { get; set; }

    public DateTimeOffset ExpiresAt { get; set; }

    public DateTimeOffset AbsoluteExpiresAt { get; set; }

    public DateTimeOffset? RevokedAt { get; set; }

    public string? ReplacedByTokenHash { get; set; }

    public string? DeviceName { get; set; }

    public DateTimeOffset? LastUsedAt { get; set; }

    // Stops two simultaneous requests from both using this token.
    public byte[] RowVersion { get; set; } = [];
}
