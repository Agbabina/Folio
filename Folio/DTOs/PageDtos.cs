public record CreatePageDto(string Title, string? Icon, string? CoverImageUrl);
public record UpdatePageDto(string Title, string? Icon, string? CoverImageUrl);
public record PageResponseDto(Guid Id, string Title, string? Icon, string? CoverImageUrl,
                              bool IsFavourite, DateTimeOffset LastOpenedAt);
public record TrashPageDto(Guid Id, string Title, DateTimeOffset DeletedAt); // list deleted pages