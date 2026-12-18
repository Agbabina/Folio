using System.ComponentModel.DataAnnotations;
using Folio.Models;

namespace Folio.DTOs;

public record CreateProjectDto(
    Guid WorkspaceId,
    [Required, StringLength(50)] string Name,
    [StringLength(2048)] string? Icon,
    [EnumDataType(typeof(Priority))] Priority Priority,
    Guid? PageId = null
);

public record UpdateProjectDto(
    [Required, StringLength(50)] string Name,
    [StringLength(2048)] string? Icon,
    [EnumDataType(typeof(Priority))] Priority Priority,
    Guid? PageId,
    bool IsCompleted
);

public record ProjectResponseDto(
    Guid Id,
    Guid WorkspaceId,
    Guid? PageId,
    string Name,
    string? Icon,
    Priority Priority,
    DateOnly CreatedAt,
    DateOnly? CompletedAt
);