
using Folio.DTOs;

namespace Folio.Interfaces;

public interface IAuthService
{
    Task<AuthResponseDto> RegisterAsync(
        RegisterDto dto,
        CancellationToken cancellationToken = default);

    Task<AuthResponseDto> LoginAsync(
        LoginDto dto,
        CancellationToken cancellationToken = default);

    Task<AuthResponseDto> RefreshAsync(
        RefreshTokenDto dto,
        CancellationToken cancellationToken = default);

    Task LogoutAsync(
        LogoutDto dto,
        CancellationToken cancellationToken = default);
}
