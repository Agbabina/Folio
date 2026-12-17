
using System.ComponentModel.DataAnnotations;

namespace Folio.DTOs;

public record RegisterDto(
    string DisplayName,
    string Email,
    string Password
);

public record LoginDto(
    string Email,
    string Password,
    [StringLength(200)] string? DeviceName = null
);

public record RefreshTokenDto(
    string RefreshToken
);

public record LogoutDto(
    string RefreshToken
);

public record UserResponseDto(
    Guid Id,
    string DisplayName,
    string Email,
    DateTimeOffset CreatedAt
);

public record AuthResponseDto(
    string AccessToken,
    DateTimeOffset AccessTokenExpiresAt,
    string RefreshToken,
    DateTimeOffset RefreshTokenExpiresAt,
    UserResponseDto User
);
