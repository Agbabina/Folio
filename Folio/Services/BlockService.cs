
using Folio.Data;
using Folio.DTOs;
using Folio.Interfaces;
using Folio.Mappings;
using Folio.Models;
using Microsoft.EntityFrameworkCore;

namespace Folio.Services;

public class BlockService(FolioDbContext context) : IBlockService
{
    // GET ALL BLOCKS
    public async Task<List<BlockResponseDto>> GetAllBlocksAsync(
        Guid? pageId = null,
        CancellationToken cancellationToken = default)
    {
        var query = context.Blocks
            .AsNoTracking()
            .Where(b => b.DeletedAt == null);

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
        var block = await context.Blocks
            .AsNoTracking()
            .FirstOrDefaultAsync(
                b => b.Id == id && b.DeletedAt == null,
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
                p => p.Id == dto.PageId && p.DeletedAt == null,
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

        // Make room for the new block.
        foreach (var existingBlock in existingBlocks)
        {
            if (existingBlock.Position >= dto.Position)
            {
                existingBlock.Position++;
            }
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
        var block = await context.Blocks
            .FirstOrDefaultAsync(
                b => b.Id == id && b.DeletedAt == null,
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
        var block = await context.Blocks
            .FirstOrDefaultAsync(
                b => b.Id == id && b.DeletedAt == null,
                cancellationToken);

        if (block is null)
        {
            return false;
        }

        var now = DateTimeOffset.UtcNow;

        block.DeletedAt = now;
        block.UpdatedAt = now;

        await context.SaveChangesAsync(cancellationToken);

        return true;
    }

    // REORDER BLOCKS
    public async Task<bool> ReorderBlockAsync(
        Guid id,
        int newPosition,
        CancellationToken cancellationToken = default)
    {
        var block = await context.Blocks
            .FirstOrDefaultAsync(
                b => b.Id == id && b.DeletedAt == null,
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
