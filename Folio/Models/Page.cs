using System.Runtime.CompilerServices;

namespace Folio.Models
{
    public class Page
    {

        public Guid Id { get; set; }

        public string Title { get; set; } = string.Empty;

        public Guid WorkspaceId { get; set; }
        public Workspace Workspace { get; set; } = null!;

        public ICollection<Block> Blocks { get; set; }
            = new List<Block>();

        public string? Icon { get; set; }          // emoji ("📄") or a URL — decide the format
        public string? CoverImageUrl { get; set; } // null = no cover
                                                   //Idk about the icon or cover url here


        public bool IsFavourite { get; set; }
        public DateTimeOffset LastOpenedAt { get; set; }
        public DateTimeOffset CreatedAt { get; set; }
        public DateTimeOffset? DeletedAt { get; set; }

    }

}
