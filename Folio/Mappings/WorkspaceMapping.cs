
using Folio.DTOs;
using Folio.Models;

namespace Folio.Mappings;

public static class WorkspaceMapping
{
    public static WorkspaceResponseDto ToResponseDto(this Workspace workspace)
    {
        return new WorkspaceResponseDto(
            workspace.Id,
            workspace.Name,
            workspace.Icon!,
            workspace.Pages?.Count(p => p.DeletedAt == null) ?? 0,
            workspace.CreatedAt
        );
    }
}
