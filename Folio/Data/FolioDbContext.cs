
using Folio.Models;
using Microsoft.EntityFrameworkCore;

namespace Folio.Data;

public class FolioDbContext : DbContext
{
    public FolioDbContext(DbContextOptions<FolioDbContext> options)
        : base(options)
    {
    }

    public DbSet<Workspace> Workspaces => Set<Workspace>();
    public DbSet<Page> Pages => Set<Page>();
    public DbSet<Block> Blocks => Set<Block>();
    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Workspace configuration
        modelBuilder.Entity<Workspace>(entity =>
        {
            entity.HasKey(w => w.Id);

            entity.Property(w => w.Name)
                .IsRequired()
                .HasMaxLength(150);
        });

        // Page configuration
        modelBuilder.Entity<Page>(entity =>
        {
            entity.HasKey(p => p.Id);

            entity.Property(p => p.Title)
                .IsRequired()
                .HasMaxLength(300);

            entity.HasOne(p => p.Workspace)
                .WithMany(w => w.Pages)
                .HasForeignKey(p => p.WorkspaceId)
                .IsRequired()
                .OnDelete(DeleteBehavior.Cascade);
        });

        // Block configuration
        modelBuilder.Entity<Block>(entity =>
        {
            entity.HasKey(b => b.Id);

            entity.Property(b => b.Content)
                .IsRequired();

            entity.Property(b => b.Type)
                .HasConversion<int>();

            entity.HasOne(b => b.Page)
                .WithMany(p => p.Blocks)
                .HasForeignKey(b => b.PageId)
                .IsRequired()
                .OnDelete(DeleteBehavior.Cascade);

            // Helps retrieve blocks in their correct order
            entity.HasIndex(b => new { b.PageId, b.Position });
        });
        // User configuration
        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(u => u.Id);

            entity.Property(u => u.DisplayName)
                .IsRequired()
                .HasMaxLength(100);

            entity.Property(u => u.Email)
                .IsRequired()
                .HasMaxLength(255);

            entity.HasIndex(u => u.Email)
                .IsUnique();

            entity.Property(u => u.PasswordHash)
                .IsRequired();

            entity.HasMany(u => u.Workspaces)
                .WithOne(w => w.User)
                .HasForeignKey(w => w.UserId)
                .IsRequired()
                .OnDelete(DeleteBehavior.Cascade);
        });

        // User configuration
        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(u => u.Id);

            entity.Property(u => u.DisplayName)
                .IsRequired()
                .HasMaxLength(100);

            entity.Property(u => u.Email)
                .IsRequired()
                .HasMaxLength(255);

            entity.Property(u => u.NormalizedEmail)
                .IsRequired()
                .HasMaxLength(255);

            entity.HasIndex(u => u.NormalizedEmail)
                .IsUnique();

            entity.Property(u => u.PasswordHash)
                .IsRequired();

            entity.HasMany(u => u.Workspaces)
                .WithOne(w => w.User)
                .HasForeignKey(w => w.UserId)
                .IsRequired()
                .OnDelete(DeleteBehavior.Cascade);
        });

        // Refresh token configuration
        modelBuilder.Entity<RefreshToken>(entity =>
        {
            entity.HasKey(rt => rt.Id);

            entity.Property(rt => rt.TokenHash)
                .IsRequired()
                .HasMaxLength(64);

            entity.Property(rt => rt.DeviceName)
                .HasMaxLength(200);

            entity.HasIndex(rt => rt.TokenHash)
                .IsUnique();

            entity.HasIndex(rt => new { rt.UserId, rt.FamilyId });

            entity.HasOne(rt => rt.User)
                .WithMany(u => u.RefreshTokens)
                .HasForeignKey(rt => rt.UserId)
                .IsRequired()
                .OnDelete(DeleteBehavior.Cascade);
        });

    }
}