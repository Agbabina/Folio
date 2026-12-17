using System.ComponentModel.DataAnnotations;

namespace Folio.DTOs;

public record CreateWorkspaceDto(
    [Required, StringLength(150)] string Name,
    [StringLength(2048)] string? Icon = null,
    Guid? Id = null
);

public record UpdateWorkspaceDto(
    [Required, StringLength(150)] string Name,
    [StringLength(2048)] string? Icon = null
);

public record WorkspaceResponseDto(
    Guid Id,
    string Name,
    string? Icon,
    int PageCount,
    DateTimeOffset CreatedAt
);
