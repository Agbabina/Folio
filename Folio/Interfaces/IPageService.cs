using Folio.DTOs;

namespace Folio.Interfaces;

public interface IPageService
{
    Task<List<PageResponseDto>> GetAllPagesAsync(Guid? workspaceId = null);
    Task<List<TrashPageDto>> GetTrashPagesAsync();
    Task<PageResponseDto?> GetPageByIdAsync(Guid id);
    Task<PageResponseDto> CreatePageAsync(Guid workspaceId, CreatePageDto dto);
    Task<PageResponseDto?> UpdatePageAsync(Guid id, UpdatePageDto dto);
    Task<bool> TrashPageAsync(Guid id);
    Task<PageResponseDto?> RestorePageAsync(Guid 
        id);
    Task<PageResponseDto?> ToggleFavouriteAsync(Guid id);
}