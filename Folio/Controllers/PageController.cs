using Folio.DTOs;
using Folio.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Folio.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class PageController(IPageService pageService) : ControllerBase
{
    // GET: api/page
    // GET: api/page?workspaceId={guid}
    [HttpGet]
    public async Task<ActionResult<List<PageResponseDto>>> GetAll([FromQuery] Guid? workspaceId) =>
        Ok(await pageService.GetAllPagesAsync(workspaceId));

    [HttpGet("trash")]
    public async Task<ActionResult<List<TrashPageDto>>> GetTrash() =>
        Ok(await pageService.GetTrashPagesAsync());

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<PageResponseDto>> GetById(Guid id)
    {
        var page = await pageService.GetPageByIdAsync(id);
        return page is null ? NotFound() : Ok(page);
    }

    // POST: api/page?workspaceId={guid}
    [HttpPost]
    public async Task<ActionResult<PageResponseDto>> Create(
        [FromQuery] Guid workspaceId, CreatePageDto dto)
    {
        var page = await pageService.CreatePageAsync(workspaceId, dto);
        return CreatedAtAction(nameof(GetById), new { id = page.Id }, page);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<PageResponseDto>> Update(Guid id, UpdatePageDto dto)
    {
        var page = await pageService.UpdatePageAsync(id, dto);
        return page is null ? NotFound() : Ok(page);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Trash(Guid id) =>
        await pageService.TrashPageAsync(id) ? NoContent() : NotFound();

    [HttpPost("{id:guid}/restore")]
    public async Task<ActionResult<PageResponseDto>> Restore(Guid id)
    {
        var page = await pageService.RestorePageAsync(id);
        return page is null ? NotFound() : Ok(page);
    }

    [HttpPatch("{id:guid}/favourite")]
    public async Task<ActionResult<PageResponseDto>> ToggleFavourite(Guid id)
    {
        var page = await pageService.ToggleFavouriteAsync(id);
        return page is null ? NotFound() : Ok(page);
    }
}
