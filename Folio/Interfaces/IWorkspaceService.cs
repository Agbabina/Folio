using Folio.DTOs;

namespace Folio.Interfaces;

public interface IWorkspaceService
{
    Task<List<WorkspaceResponseDto>> GetWorkspacesAsync();
    Task<WorkspaceResponseDto?> GetWorkspaceByIdAsync(Guid id);
    Task<WorkspaceResponseDto> CreateWorkspaceAsync(CreateWorkspaceDto dto);
    Task<WorkspaceResponseDto?> UpdateWorkspaceAsync(Guid id, UpdateWorkspaceDto dto);
    Task<bool> DeleteWorkspaceAsync(Guid id);
}