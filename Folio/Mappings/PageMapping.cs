using Folio.DTOs;
using Folio.Models;

namespace Folio.Mappings;

public static class PageMapping
{
    public static PageResponseDto ToResponseDto(this Page page) => new(
        page.Id,
        page.Title,
        page.Icon,
        page.CoverImageUrl,
        page.IsFavourite,
        page.LastOpenedAt);

    public static TrashPageDto ToTrashDto(this Page page) => new(
        page.Id,
        page.Title,
        page.DeletedAt!.Value);
}