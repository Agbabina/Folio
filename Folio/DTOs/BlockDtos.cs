using System.ComponentModel.DataAnnotations;
using Folio.Models;

namespace Folio.DTOs;

public record CreateBlockDto(
    Guid PageId,
    [EnumDataType(typeof(BlockType))] BlockType Type,
    [Required(AllowEmptyStrings = true), StringLength(100_000)] string Content,
    int Position,
    Guid? Id = null
);

public record UpdateBlockDto(
    [EnumDataType(typeof(BlockType))] BlockType Type,
    [Required(AllowEmptyStrings = true), StringLength(100_000)] string Content
);

public record BlockResponseDto(
    Guid Id,
    Guid PageId,
    BlockType Type,
    string Content,
    int Position,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt
);

public record ReorderBlockDto(int NewPosition);
