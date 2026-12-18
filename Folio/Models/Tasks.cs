namespace Folio.Models
{
    public class Tasks
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Comment { get; set; }
        public string? Description { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateOnly CompletedAt { get; set; }

    }
}
