using System.ComponentModel.DataAnnotations;

namespace Folio.DTOs;

public record CreatePageDto(
    [Required(AllowEmptyStrings = true), StringLength(300)] string Title,
    [StringLength(2048)] string? Icon,
    [StringLength(2048)] string? CoverImageUrl,
    Guid? Id = null
);

public record UpdatePageDto(
    [Required(AllowEmptyStrings = true), StringLength(300)] string Title,
    [StringLength(2048)] string? Icon,
    [StringLength(2048)] string? CoverImageUrl
);

public record PageResponseDto(
    Guid Id,
    string Title,
    string? Icon,
    string? CoverImageUrl,
    bool IsFavourite,
    DateTimeOffset LastOpenedAt
);

public record TrashPageDto(Guid Id, string Title, DateTimeOffset DeletedAt);
