using Folio.Data;
using Folio.DTOs;
using Folio.Interfaces;
using Folio.Mappings;
using Folio.Models;
using Microsoft.EntityFrameworkCore;

namespace Folio.Services;

public class PageService(FolioDbContext context, ICurrentUser currentUser) : IPageService
{
    // Pages in the current user's workspaces that have not been deleted.
    private IQueryable<Page> OwnPages =>
        context.Pages.Where(p =>
            p.Workspace.UserId == currentUser.Id && p.Workspace.DeletedAt == null);

    public async Task<List<PageResponseDto>> GetAllPagesAsync(Guid? workspaceId = null)
    {
        return await OwnPages
            .AsNoTracking()
            .Where(p => p.DeletedAt == null)
            .Where(p => workspaceId == null || p.WorkspaceId == workspaceId)
            .OrderByDescending(p => p.LastOpenedAt)
            .Select(p => new PageResponseDto(
                p.Id, p.Title, p.Icon, p.CoverImageUrl, p.IsFavourite, p.LastOpenedAt))
            .ToListAsync();
    }

    public async Task<List<TrashPageDto>> GetTrashPagesAsync()
    {
        return await OwnPages
            .AsNoTracking()
            .Where(p => p.DeletedAt != null)
            .OrderByDescending(p => p.DeletedAt)
            .Select(p => new TrashPageDto(p.Id, p.Title, p.DeletedAt!.Value))
            .ToListAsync();
    }

    public async Task<PageResponseDto?> GetPageByIdAsync(Guid id)
    {
        var page = await OwnPages
            .FirstOrDefaultAsync(p => p.Id == id && p.DeletedAt == null);

        if (page is null) return null;

        // track "recently opened" — this is why we don't use AsNoTracking here
        page.LastOpenedAt = DateTimeOffset.UtcNow;
        await context.SaveChangesAsync();

        return page.ToResponseDto();
    }

    public async Task<PageResponseDto> CreatePageAsync(Guid workspaceId, CreatePageDto dto)
    {
        var workspaceExists = await context.Workspaces
            .AnyAsync(w => w.Id == workspaceId &&
                           w.UserId == currentUser.Id &&
                           w.DeletedAt == null);

        if (!workspaceExists)
            throw new KeyNotFoundException($"Workspace {workspaceId} was not found.");

        var now = DateTimeOffset.UtcNow;
        var page = new Page
        {
            Id = Guid.NewGuid(),
            WorkspaceId = workspaceId,
            Title = dto.Title,
            Icon = dto.Icon,
            CoverImageUrl = dto.CoverImageUrl,
            IsFavourite = false,
            LastOpenedAt = now,
            CreatedAt = now
        };

        context.Pages.Add(page);
        await context.SaveChangesAsync();

        return page.ToResponseDto();
    }

    public async Task<PageResponseDto?> UpdatePageAsync(Guid id, UpdatePageDto dto)
    {
        var page = await OwnPages
            .FirstOrDefaultAsync(p => p.Id == id && p.DeletedAt == null);

        if (page is null) return null;

        page.Title = dto.Title;
        page.Icon = dto.Icon;
        page.CoverImageUrl = dto.CoverImageUrl;

        await context.SaveChangesAsync();
        return page.ToResponseDto();
    }

    public async Task<bool> TrashPageAsync(Guid id)
    {
        var page = await OwnPages
            .FirstOrDefaultAsync(p => p.Id == id && p.DeletedAt == null);

        if (page is null) return false;

        page.DeletedAt = DateTimeOffset.UtcNow;
        await context.SaveChangesAsync();
        return true;
    }

    public async Task<PageResponseDto?> RestorePageAsync(Guid id)
    {
        var page = await OwnPages
            .FirstOrDefaultAsync(p => p.Id == id && p.DeletedAt != null);

        if (page is null) return null;

        page.DeletedAt = null;
        page.LastOpenedAt = DateTimeOffset.UtcNow;

        await context.SaveChangesAsync();
        return page.ToResponseDto();
    }

    public async Task<PageResponseDto?> ToggleFavouriteAsync(Guid id)
    {
        var page = await OwnPages
            .FirstOrDefaultAsync(p => p.Id == id && p.DeletedAt == null);

        if (page is null) return null;

        page.IsFavourite = !page.IsFavourite;
        await context.SaveChangesAsync();
        return page.ToResponseDto();
    }
}