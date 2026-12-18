using Folio.Data;
using Folio.DTOs;
using Folio.Interfaces;
using Folio.Models;
using Microsoft.EntityFrameworkCore;

namespace Folio.Services;

public class ProjectService(FolioDbContext context) : IProjectService
{
    private IQueryable<Project> OwnedBy(Guid userId) =>
        context.Projects.Where(p =>
            p.DeletedAt == null &&
            p.Workspace.DeletedAt == null &&
            p.Workspace.UserId == userId);

    public async Task<List<ProjectResponseDto>> GetAllAsync(
        Guid userId, Guid? workspaceId, CancellationToken ct)
    {
        var projects = await OwnedBy(userId)
            .AsNoTracking()
            .Where(p => workspaceId == null || p.WorkspaceId == workspaceId)
            .OrderBy(p => p.Name)
            .ToListAsync(ct);

        return projects.Select(ToDto).ToList();
    }

    public async Task<ProjectResponseDto?> GetByIdAsync(Guid userId, Guid id, CancellationToken ct)
    {
        var project = await OwnedBy(userId)
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == id, ct);

        return project is null ? null : ToDto(project);
    }

    public async Task<ProjectResponseDto> CreateAsync(
        Guid userId, CreateProjectDto dto, CancellationToken ct)
    {
        var workspaceExists = await context.Workspaces.AnyAsync(
            w => w.Id == dto.WorkspaceId && w.UserId == userId && w.DeletedAt == null, ct);

        if (!workspaceExists)
            throw new KeyNotFoundException("Workspace not found.");

        await EnsurePageAsync(dto.PageId, dto.WorkspaceId, ct);

        var project = new Project
        {
            Id = Guid.NewGuid(),
            WorkspaceId = dto.WorkspaceId,
            PageId = dto.PageId,
            Name = dto.Name.Trim(),
            Icon = dto.Icon,
            Priority = dto.Priority,
            CreatedAt = Today()
        };

        context.Projects.Add(project);
        await context.SaveChangesAsync(ct);

        return ToDto(project);
    }

    public async Task<ProjectResponseDto?> UpdateAsync(
        Guid userId, Guid id, UpdateProjectDto dto, CancellationToken ct)
    {
        var project = await OwnedBy(userId).FirstOrDefaultAsync(p => p.Id == id, ct);

        if (project is null)
            return null;

        await EnsurePageAsync(dto.PageId, project.WorkspaceId, ct);

        project.Name = dto.Name.Trim();
        project.Icon = dto.Icon;
        project.Priority = dto.Priority;
        project.PageId = dto.PageId;
        // Keep the original completion date if it was already completed.
        project.CompletedAt = dto.IsCompleted ? project.CompletedAt ?? Today() : null;

        await context.SaveChangesAsync(ct);

        return ToDto(project);
    }

    public async Task<bool> DeleteAsync(Guid userId, Guid id, CancellationToken ct)
    {
        var project = await OwnedBy(userId).FirstOrDefaultAsync(p => p.Id == id, ct);

        if (project is null)
            return false;

        project.DeletedAt = DateTimeOffset.UtcNow;
        await context.SaveChangesAsync(ct);

        return true;
    }

    // A linked page must be a live page in the same workspace.
    private async Task EnsurePageAsync(Guid? pageId, Guid workspaceId, CancellationToken ct)
    {
        if (pageId is null)
            return;

        var exists = await context.Pages.AnyAsync(
            p => p.Id == pageId && p.WorkspaceId == workspaceId && p.DeletedAt == null, ct);

        if (!exists)
            throw new KeyNotFoundException("Page not found.");
    }

    private static DateOnly Today() => DateOnly.FromDateTime(DateTime.UtcNow);

    private static ProjectResponseDto ToDto(Project p) => new(
        p.Id, p.WorkspaceId, p.PageId, p.Name, p.Icon, p.Priority, p.CreatedAt, p.CompletedAt);
}