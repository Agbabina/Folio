
namespace Folio.Models;

public class Workspace
{
    public Guid Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string? Icon { get; set; }

    public ICollection<Page> Pages { get; set; } = new List<Page>();

    public DateTimeOffset CreatedAt { get; set; }
    
    public DateTimeOffset UpdatedAt { get; set; }

    public DateTimeOffset? DeletedAt { get; set; }
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;
}
