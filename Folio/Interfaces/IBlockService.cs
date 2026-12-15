
using Folio.DTOs;

namespace Folio.Interfaces;

public interface IBlockService
{
    Task<List<BlockResponseDto>> GetAllBlocksAsync(
        Guid? pageId = null,
        CancellationToken cancellationToken = default);

    Task<BlockResponseDto?> GetBlockByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default);

    Task<BlockResponseDto> CreateBlockAsync(
        CreateBlockDto dto,
        CancellationToken cancellationToken = default);

    Task<BlockResponseDto?> UpdateBlockAsync(
        Guid id,
        UpdateBlockDto dto,
        CancellationToken cancellationToken = default);

    Task<bool> DeleteBlockAsync(
        Guid id,
        CancellationToken cancellationToken = default);

    Task<bool> ReorderBlockAsync(
        Guid id,
        int newPosition,
        CancellationToken cancellationToken = default);
}
