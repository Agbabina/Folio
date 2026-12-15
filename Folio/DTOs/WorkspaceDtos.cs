
namespace Folio.DTOs;

public record CreateWorkspaceDto(
    string Name,
    string? Icon = null
);

public record UpdateWorkspaceDto(
    string Name,
    string? Icon = null
);

public record WorkspaceResponseDto(
    Guid Id,
    string Name,
    string? Icon,
    int PageCount,
    DateTimeOffset CreatedAt
);
