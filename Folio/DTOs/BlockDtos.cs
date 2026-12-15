
using Folio.Models;

namespace Folio.DTOs;

public record CreateBlockDto(
    Guid PageId,
    BlockType Type,
    string Content,
    int Position
);

public record UpdateBlockDto(
    BlockType Type,
    string Content,
    int Position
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