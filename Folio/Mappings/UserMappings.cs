
using Folio.DTOs;
using Folio.Models;

namespace Folio.Mappings;

public static class UserMapping
{
    public static UserResponseDto ToResponseDto(this User user)
    {
        return new UserResponseDto(
            user.Id,
            user.DisplayName,
            user.Email,
            user.CreatedAt
        );
    }
}
