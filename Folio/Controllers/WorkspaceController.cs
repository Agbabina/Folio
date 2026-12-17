using Folio.DTOs;
using Folio.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Folio.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class WorkspaceController(IWorkspaceService workspaceService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<WorkspaceResponseDto>>> GetAll() =>
        Ok(await workspaceService.GetWorkspacesAsync());

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<WorkspaceResponseDto>> GetById(Guid id)
    {
        var workspace = await workspaceService.GetWorkspaceByIdAsync(id);
        return workspace is null ? NotFound() : Ok(workspace);
    }

    [HttpPost]
    public async Task<ActionResult<WorkspaceResponseDto>> Create(CreateWorkspaceDto dto)
    {
        var workspace = await workspaceService.CreateWorkspaceAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = workspace.Id }, workspace);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<WorkspaceResponseDto>> Update(Guid id, UpdateWorkspaceDto dto)
    {
        var workspace = await workspaceService.UpdateWorkspaceAsync(id, dto);
        return workspace is null ? NotFound() : Ok(workspace);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id) =>
        await workspaceService.DeleteWorkspaceAsync(id) ? NoContent() : NotFound();
}
