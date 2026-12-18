using System.Security.Claims;
using Folio.DTOs;
using Folio.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Folio.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class ProjectController(IProjectService projectService) : ControllerBase
{
    // The token's "sub" claim, under either of the names it can arrive as.
    private Guid UserId => Guid.Parse(
        User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub")!);

    [HttpGet]
    public async Task<ActionResult<List<ProjectResponseDto>>> GetAll(
        [FromQuery] Guid? workspaceId, CancellationToken ct) =>
        Ok(await projectService.GetAllAsync(UserId, workspaceId, ct));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ProjectResponseDto>> GetById(Guid id, CancellationToken ct)
    {
        var project = await projectService.GetByIdAsync(UserId, id, ct);
        return project is null ? NotFound() : Ok(project);
    }

    [HttpPost]
    public async Task<ActionResult<ProjectResponseDto>> Create(
        CreateProjectDto dto, CancellationToken ct)
    {
        var project = await projectService.CreateAsync(UserId, dto, ct);
        return CreatedAtAction(nameof(GetById), new { id = project.Id }, project);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ProjectResponseDto>> Update(
        Guid id, UpdateProjectDto dto, CancellationToken ct)
    {
        var project = await projectService.UpdateAsync(UserId, id, dto, ct);
        return project is null ? NotFound() : Ok(project);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct) =>
        await projectService.DeleteAsync(UserId, id, ct) ? NoContent() : NotFound();
}