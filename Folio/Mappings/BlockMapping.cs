
using Folio.DTOs;
using Folio.Models;

namespace Folio.Mappings;

public static class BlockMapping
{
    public static BlockResponseDto ToResponseDto(this Block block) => new(
        block.Id,
        block.PageId,
        block.Type,
        block.Content,
        block.Position,
        block.CreatedAt,
        block.UpdatedAt
    );
}
