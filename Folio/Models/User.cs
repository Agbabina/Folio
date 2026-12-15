using static System.Runtime.InteropServices.JavaScript.JSType;

namespace Folio.Models
{
    public class User
    {
        public Guid Id { get; set; }
        public string DisplayName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string PasswordHash { get; set; } = string.Empty;
        public DateTimeOffset CreatedAt { get; set; }
        public DateTimeOffset UpdatedAt { get; set; }
        public DateTimeOffset? DeletedAt { get; set; }
        public ICollection<Workspace> Workspaces { get; set; } = new List<Workspace>();

        public ICollection<RefreshToken> RefreshTokens { get; set; }
    = new List<RefreshToken>();

        public string NormalizedEmail { get; set; } = string.Empty;
    }
}