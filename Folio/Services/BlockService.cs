
using Folio.Data;
using Folio.DTOs;
using Folio.Interfaces;
using Folio.Mappings;
using Folio.Models;
using Microsoft.EntityFrameworkCore;

namespace Folio.Services;

public class BlockService(FolioDbContext context, ICurrentUser currentUser) : IBlockService
{
    // Live blocks on live pages in the current user's workspaces.
    private IQueryable<Block> OwnBlocks =>
        context.Blocks.Where(b =>
            b.DeletedAt == null &&
            b.Page.DeletedAt == null &&
            b.Page.Workspace.DeletedAt == null &&
            b.Page.Workspace.UserId == currentUser.Id);

    // GET ALL BLOCKS
    public async Task<List<BlockResponseDto>> GetAllBlocksAsync(
        Guid? pageId = null,
        CancellationToken cancellationToken = default)
    {
        var query = OwnBlocks
            .AsNoTracking();

        if (pageId.HasValue)
        {
            query = query.Where(b => b.PageId == pageId.Value);
        }

        var blocks = await query
            .OrderBy(b => b.Position)
            .ToListAsync(cancellationToken);

        return blocks
            .Select(b => b.ToResponseDto())
            .ToList();
    }

    // GET BLOCK BY ID
    public async Task<BlockResponseDto?> GetBlockByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var block = await OwnBlocks
            .AsNoTracking()
            .FirstOrDefaultAsync(
                b => b.Id == id,
                cancellationToken);

        return block?.ToResponseDto();
    }

    // CREATE BLOCK
    public async Task<BlockResponseDto> CreateBlockAsync(
        CreateBlockDto dto,
        CancellationToken cancellationToken = default)
    {
        var pageExists = await context.Pages
            .AnyAsync(
                p => p.Id == dto.PageId &&
                     p.DeletedAt == null &&
                     p.Workspace.DeletedAt == null &&
                     p.Workspace.UserId == currentUser.Id,
                cancellationToken);

        if (!pageExists)
        {
            throw new KeyNotFoundException("Page not found.");
        }

        var existingBlocks = await context.Blocks
            .Where(b => b.PageId == dto.PageId && b.DeletedAt == null)
            .OrderBy(b => b.Position)
            .ToListAsync(cancellationToken);

        if (dto.Position < 0 || dto.Position > existingBlocks.Count)
        {
            throw new ArgumentOutOfRangeException(
                nameof(dto.Position),
                "Invalid block position.");
        }

        // Renumber the existing blocks, leaving a slot for the new one.
        for (var i = 0; i < existingBlocks.Count; i++)
        {
            existingBlocks[i].Position = i < dto.Position ? i : i + 1;
        }

        var now = DateTimeOffset.UtcNow;

        var block = new Block
        {
            Id = Guid.NewGuid(),
            PageId = dto.PageId,
            Type = dto.Type,
            Content = dto.Content,
            Position = dto.Position,
            CreatedAt = now,
            UpdatedAt = now
        };

        context.Blocks.Add(block);

        await context.SaveChangesAsync(cancellationToken);

        return block.ToResponseDto();
    }

    // UPDATE BLOCK
    public async Task<BlockResponseDto?> UpdateBlockAsync(
        Guid id,
        UpdateBlockDto dto,
        CancellationToken cancellationToken = default)
    {
        var block = await OwnBlocks
            .FirstOrDefaultAsync(
                b => b.Id == id,
                cancellationToken);

        if (block is null)
        {
            return null;
        }

        block.Type = dto.Type;
        block.Content = dto.Content;
        block.UpdatedAt = DateTimeOffset.UtcNow;

        await context.SaveChangesAsync(cancellationToken);

        return block.ToResponseDto();
    }

    // DELETE BLOCK (SOFT DELETE)
    public async Task<bool> DeleteBlockAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var block = await OwnBlocks
            .FirstOrDefaultAsync(
                b => b.Id == id,
                cancellationToken);

        if (block is null)
        {
            return false;
        }

        var now = DateTimeOffset.UtcNow;

        block.DeletedAt = now;
        block.UpdatedAt = now;

        // Close the gap left by the deleted block.
        var remaining = await context.Blocks
            .Where(b => b.PageId == block.PageId &&
                        b.DeletedAt == null &&
                        b.Id != block.Id)
            .OrderBy(b => b.Position)
            .ToListAsync(cancellationToken);

        for (var i = 0; i < remaining.Count; i++)
        {
            remaining[i].Position = i;
        }

        await context.SaveChangesAsync(cancellationToken);

        return true;
    }

    // REORDER BLOCKS
    public async Task<bool> ReorderBlockAsync(
        Guid id,
        int newPosition,
        CancellationToken cancellationToken = default)
    {
        var block = await OwnBlocks
            .FirstOrDefaultAsync(
                b => b.Id == id,
                cancellationToken);

        if (block is null)
        {
            return false;
        }

        var blocks = await context.Blocks
            .Where(b => b.PageId == block.PageId && b.DeletedAt == null)
            .OrderBy(b => b.Position)
            .ToListAsync(cancellationToken);

        if (newPosition < 0 || newPosition >= blocks.Count)
        {
            return false;
        }

        // Remove the selected block from its current position.
        blocks.Remove(block);

        // Insert it at the requested position.
        blocks.Insert(newPosition, block);

        // Reassign positions to maintain a continuous order.
        for (int i = 0; i < blocks.Count; i++)
        {
            blocks[i].Position = i;
            blocks[i].UpdatedAt = DateTimeOffset.UtcNow;
        }

        await context.SaveChangesAsync(cancellationToken);

        return true;
    }
}
