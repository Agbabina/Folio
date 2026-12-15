
using Folio.Data;
using Folio.DTOs;
using Folio.Interfaces;
using Folio.Models;
using Microsoft.EntityFrameworkCore;

namespace Folio.Services;

public class WorkspaceService(FolioDbContext context) : IWorkspaceService
{
    // GET ALL WORKSPACES
    public async Task<List<WorkspaceResponseDto>> GetWorkspacesAsync()
    {
        return await context.Workspaces
            .AsNoTracking()
            .Where(w => w.DeletedAt == null)
            .OrderBy(w => w.Name)
            .Select(w => new WorkspaceResponseDto(
                w.Id,
                w.Name,
                w.Icon,
                w.Pages.Count(p => p.DeletedAt == null),
                w.CreatedAt))
            .ToListAsync();
    }

    // GET WORKSPACE BY ID
    public async Task<WorkspaceResponseDto?> GetWorkspaceByIdAsync(Guid id)
    {
        return await context.Workspaces
            .AsNoTracking()
            .Where(w => w.Id == id && w.DeletedAt == null)
            .Select(w => new WorkspaceResponseDto(
                w.Id,
                w.Name,
                w.Icon,
                w.Pages.Count(p => p.DeletedAt == null),
                w.CreatedAt))
            .FirstOrDefaultAsync();
    }

    // CREATE WORKSPACE
    public async Task<WorkspaceResponseDto> CreateWorkspaceAsync(
        CreateWorkspaceDto dto)
    {
        var now = DateTimeOffset.UtcNow;

        var workspace = new Workspace
        {
            Id = Guid.NewGuid(),
            Name = dto.Name,
            Icon = dto.Icon,
            CreatedAt = now,
            UpdatedAt = now
        };

        context.Workspaces.Add(workspace);
        await context.SaveChangesAsync();

        return new WorkspaceResponseDto(
            workspace.Id,
            workspace.Name,
            workspace.Icon,
            0,
            workspace.CreatedAt);
    }

    // UPDATE WORKSPACE
    public async Task<WorkspaceResponseDto?> UpdateWorkspaceAsync(
        Guid id,
        UpdateWorkspaceDto dto)
    {
        var workspace = await context.Workspaces
            .FirstOrDefaultAsync(w => w.Id == id && w.DeletedAt == null);

        if (workspace is null)
            return null;

        workspace.Name = dto.Name;
        workspace.Icon = dto.Icon;
        workspace.UpdatedAt = DateTimeOffset.UtcNow;

        await context.SaveChangesAsync();

        var pageCount = await context.Pages
            .CountAsync(p => p.WorkspaceId == id && p.DeletedAt == null);

        return new WorkspaceResponseDto(
            workspace.Id,
            workspace.Name,
            workspace.Icon,
            pageCount,
            workspace.CreatedAt);
    }

    // DELETE WORKSPACE (SOFT DELETE)
    public async Task<bool> DeleteWorkspaceAsync(Guid id)
    {
        var workspace = await context.Workspaces
            .Include(w => w.Pages)
            .FirstOrDefaultAsync(w => w.Id == id && w.DeletedAt == null);

        if (workspace is null)
            return false;

        var now = DateTimeOffset.UtcNow;

        workspace.DeletedAt = now;
        workspace.UpdatedAt = now;

        foreach (var page in workspace.Pages.Where(p => p.DeletedAt == null))
        {
            page.DeletedAt = now;
        }

        await context.SaveChangesAsync();

        return true;
    }
}
