
namespace Folio.Models
{
    public class Block
    {
        public Guid Id { get; set; }

        public Guid PageId { get; set; }
        public Page Page { get; set; } = null!;

        public BlockType Type { get; set; }

        public string Content { get; set; } = string.Empty;

        public int Position { get; set; }

        public DateTimeOffset CreatedAt { get; set; }

        public DateTimeOffset UpdatedAt { get; set; }

        public DateTimeOffset? DeletedAt { get; set; }
    }
}
