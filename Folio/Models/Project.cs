namespace Folio.Models;

public class Project
{
    public Guid Id { get; set; }

    public Guid WorkspaceId { get; set; }
    public Workspace Workspace { get; set; } = null!;

    public Guid? PageId { get; set; }
    public Page? Page { get; set; }

    public string Name { get; set; } = string.Empty;
    public string? Icon { get; set; }
    public Priority Priority { get; set; }

    public ICollection<Tasks> Tasks { get; set; } = new List<Tasks>();

    public DateOnly CreatedAt { get; set; }
    public DateOnly? CompletedAt { get; set; }
    public DateTimeOffset? DeletedAt { get; set; }
}