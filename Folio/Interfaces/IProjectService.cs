using Folio.DTOs;

namespace Folio.Interfaces;

public interface IProjectService
{
    Task<List<ProjectResponseDto>> GetAllAsync(Guid userId, Guid? workspaceId, CancellationToken ct);
    Task<ProjectResponseDto?> GetByIdAsync(Guid userId, Guid id, CancellationToken ct);
    Task<ProjectResponseDto> CreateAsync(Guid userId, CreateProjectDto dto, CancellationToken ct);
    Task<ProjectResponseDto?> UpdateAsync(Guid userId, Guid id, UpdateProjectDto dto, CancellationToken ct);
    Task<bool> DeleteAsync(Guid userId, Guid id, CancellationToken ct);
}