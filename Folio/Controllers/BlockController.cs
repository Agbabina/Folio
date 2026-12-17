
using Folio.DTOs;
using Folio.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Folio.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class BlockController(IBlockService blockService) : ControllerBase
{
    // GET: api/block
    // GET: api/block?pageId={guid}
    [HttpGet]
    public async Task<ActionResult<List<BlockResponseDto>>> GetAllBlocks(
        [FromQuery] Guid? pageId,
        CancellationToken cancellationToken)
    {
        var blocks = await blockService.GetAllBlocksAsync(
            pageId,
            cancellationToken);

        return Ok(blocks);
    }

    // GET: api/block/{id}
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<BlockResponseDto>> GetBlockById(
        Guid id,
        CancellationToken cancellationToken)
    {
        var block = await blockService.GetBlockByIdAsync(
            id,
            cancellationToken);

        if (block is null)
        {
            return NotFound(new { message = "Block not found." });
        }

        return Ok(block);
    }

    // POST: api/block
    [HttpPost]
    public async Task<ActionResult<BlockResponseDto>> CreateBlock(
        [FromBody] CreateBlockDto dto,
        CancellationToken cancellationToken)
    {
        try
        {
            var block = await blockService.CreateBlockAsync(
                dto,
                cancellationToken);

            return CreatedAtAction(
                nameof(GetBlockById),
                new { id = block.Id },
                block);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (ArgumentOutOfRangeException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // PUT: api/block/{id}
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<BlockResponseDto>> UpdateBlock(
        Guid id,
        [FromBody] UpdateBlockDto dto,
        CancellationToken cancellationToken)
    {
        var block = await blockService.UpdateBlockAsync(
            id,
            dto,
            cancellationToken);

        if (block is null)
        {
            return NotFound(new { message = "Block not found." });
        }

        return Ok(block);
    }

    // DELETE: api/block/{id}
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteBlock(
        Guid id,
        CancellationToken cancellationToken)
    {
        var deleted = await blockService.DeleteBlockAsync(
            id,
            cancellationToken);

        if (!deleted)
        {
            return NotFound(new { message = "Block not found." });
        }

        return NoContent();
    }

    // PATCH: api/block/{id}/reorder
    [HttpPatch("{id:guid}/reorder")]
    public async Task<IActionResult> ReorderBlock(
        Guid id,
        [FromBody] ReorderBlockDto dto,
        CancellationToken cancellationToken)
    {
        var reordered = await blockService.ReorderBlockAsync(
            id,
            dto.NewPosition,
            cancellationToken);

        if (!reordered)
        {
            return BadRequest(new
            {
                message = "Block not found or invalid position."
            });
        }

        return NoContent();
    }
}
