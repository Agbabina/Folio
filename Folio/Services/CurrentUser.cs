using System.IdentityModel.Tokens.Jwt;
using Folio.Interfaces;

namespace Folio.Services;

public class CurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    public Guid Id =>
        Guid.TryParse(
            accessor.HttpContext?.User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value,
            out var id)
            ? id
            : throw new UnauthorizedAccessException("No authenticated user.");
}
