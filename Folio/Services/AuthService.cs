
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Folio.Data;
using Folio.DTOs;
using Folio.Interfaces;
using Folio.Mappings;
using Folio.Models;
using Folio.Options;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace Folio.Services;

public class AuthService(
    FolioDbContext context,
    IPasswordHasher<User> passwordHasher,
    IOptions<JwtOptions> jwtOptions) : IAuthService
{
    private readonly JwtOptions _jwt = jwtOptions.Value;

    public async Task<AuthResponseDto> RegisterAsync(
        RegisterDto dto,
        CancellationToken cancellationToken = default)
    {
        ValidateRegistration(dto);

        var email = dto.Email.Trim();
        var normalizedEmail = email.ToUpperInvariant();

        var emailExists = await context.Users.AnyAsync(
            u => u.NormalizedEmail == normalizedEmail &&
                 u.DeletedAt == null,
            cancellationToken);

        if (emailExists)
            throw new InvalidOperationException("An account with this email already exists.");

        var now = DateTimeOffset.UtcNow;

        var user = new User
        {
            Id = Guid.NewGuid(),
            DisplayName = dto.DisplayName.Trim(),
            Email = email,
            NormalizedEmail = normalizedEmail,
            CreatedAt = now,
            UpdatedAt = now
        };

        user.PasswordHash = passwordHasher.HashPassword(
            user,
            dto.Password);

        context.Users.Add(user);

        await context.SaveChangesAsync(cancellationToken);

        return await CreateSessionAsync(
            user,
            null,
            cancellationToken);
    }

    public async Task<AuthResponseDto> LoginAsync(
        LoginDto dto,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(dto.Email) ||
            string.IsNullOrEmpty(dto.Password))
        {
            throw new UnauthorizedAccessException("Invalid email or password.");
        }

        var normalizedEmail = dto.Email.Trim().ToUpperInvariant();

        var user = await context.Users.FirstOrDefaultAsync(
            u => u.NormalizedEmail == normalizedEmail &&
                 u.DeletedAt == null,
            cancellationToken);

        if (user is null)
            throw new UnauthorizedAccessException("Invalid email or password.");

        var verification = passwordHasher.VerifyHashedPassword(
            user,
            user.PasswordHash,
            dto.Password);

        if (verification == PasswordVerificationResult.Failed)
            throw new UnauthorizedAccessException("Invalid email or password.");

        if (verification == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash = passwordHasher.HashPassword(
                user,
                dto.Password);

            user.UpdatedAt = DateTimeOffset.UtcNow;
            await context.SaveChangesAsync(cancellationToken);
        }

        return await CreateSessionAsync(
            user,
            dto.DeviceName,
            cancellationToken);
    }

    public async Task<AuthResponseDto> RefreshAsync(
        RefreshTokenDto dto,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(dto.RefreshToken))
            throw new UnauthorizedAccessException("Invalid refresh token.");

        var tokenHash = HashToken(dto.RefreshToken);

        await using var transaction =
            await context.Database.BeginTransactionAsync(cancellationToken);

        var storedToken = await context.RefreshTokens
            .Include(rt => rt.User)
            .FirstOrDefaultAsync(
                rt => rt.TokenHash == tokenHash,
                cancellationToken);

        if (storedToken is null)
            throw new UnauthorizedAccessException("Invalid refresh token.");

        var now = DateTimeOffset.UtcNow;

        // A rotated token has been presented again.
        // Revoke every token belonging to this session family.
        if (storedToken.RevokedAt.HasValue)
        {
            if (storedToken.ReplacedByTokenHash is not null)
            {
                await RevokeFamilyAsync(
                    storedToken.FamilyId, now, cancellationToken);
                await transaction.CommitAsync(cancellationToken);
            }

            throw new UnauthorizedAccessException(
                "Refresh token reuse detected. Please log in again.");
        }

        if (storedToken.ExpiresAt <= now ||
            storedToken.AbsoluteExpiresAt <= now ||
            storedToken.User.DeletedAt != null)
        {
            await RevokeFamilyAsync(
                storedToken.FamilyId, now, cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            throw new UnauthorizedAccessException(
                "Your session has expired. Please log in again.");
        }

        var user = storedToken.User;
        var familyId = storedToken.FamilyId;
        var absoluteExpiresAt = storedToken.AbsoluteExpiresAt;
        var deviceName = storedToken.DeviceName;

        storedToken.RevokedAt = now;
        storedToken.LastUsedAt = now;

        var response = CreateTokenPair(
            user,
            familyId,
            absoluteExpiresAt,
            deviceName);

        storedToken.ReplacedByTokenHash =
     HashToken(response.Response.RefreshToken);

        context.RefreshTokens.Add(response.StoredRefreshToken);

        try
        {
            await context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            // Another request used this token first.
            throw new UnauthorizedAccessException("Invalid refresh token.");
        }

        await transaction.CommitAsync(cancellationToken);

        return response.Response;
    }

    public async Task LogoutAsync(
        LogoutDto dto,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(dto.RefreshToken))
            return;

        var tokenHash = HashToken(dto.RefreshToken);

        var storedToken = await context.RefreshTokens
            .FirstOrDefaultAsync(
                rt => rt.TokenHash == tokenHash,
                cancellationToken);

        if (storedToken is null)
            return;

        // Revoke the whole session, in case the token was rotated a moment ago.
        await RevokeFamilyAsync(
            storedToken.FamilyId, DateTimeOffset.UtcNow, cancellationToken);
    }

    private Task<int> RevokeFamilyAsync(
        Guid familyId,
        DateTimeOffset now,
        CancellationToken cancellationToken) =>
        context.RefreshTokens
            .Where(rt => rt.FamilyId == familyId && rt.RevokedAt == null)
            .ExecuteUpdateAsync(
                s => s.SetProperty(rt => rt.RevokedAt, now),
                cancellationToken);

    private async Task<AuthResponseDto> CreateSessionAsync(
        User user,
        string? deviceName,
        CancellationToken cancellationToken)
    {
        var now = DateTimeOffset.UtcNow;

        var absoluteExpiresAt = now.AddDays(
            _jwt.RefreshTokenAbsoluteDays);

        var tokenPair = CreateTokenPair(
            user,
            Guid.NewGuid(),
            absoluteExpiresAt,
            deviceName);

        context.RefreshTokens.Add(tokenPair.StoredRefreshToken);

        await context.SaveChangesAsync(cancellationToken);

        return tokenPair.Response;
    }

    private (AuthResponseDto Response, RefreshToken StoredRefreshToken)
        CreateTokenPair(
            User user,
            Guid familyId,
            DateTimeOffset absoluteExpiresAt,
            string? deviceName)
    {
        var now = DateTimeOffset.UtcNow;

        var accessExpiresAt = now.AddMinutes(
            _jwt.AccessTokenMinutes);

        var refreshExpiresAt = Min(
            now.AddDays(_jwt.RefreshTokenInactivityDays),
            absoluteExpiresAt);

        var rawRefreshToken = Convert.ToBase64String(
            RandomNumberGenerator.GetBytes(64));

        var tokenHash = HashToken(rawRefreshToken);

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, user.Email),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var key = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(_jwt.SecretKey));

        var credentials = new SigningCredentials(
            key,
            SecurityAlgorithms.HmacSha256);

        var jwt = new JwtSecurityToken(
            issuer: _jwt.Issuer,
            audience: _jwt.Audience,
            claims: claims,
            notBefore: now.UtcDateTime,
            expires: accessExpiresAt.UtcDateTime,
            signingCredentials: credentials);

        var accessToken = new JwtSecurityTokenHandler()
            .WriteToken(jwt);

        var storedRefreshToken = new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            TokenHash = tokenHash,
            FamilyId = familyId,
            CreatedAt = now,
            ExpiresAt = refreshExpiresAt,
            AbsoluteExpiresAt = absoluteExpiresAt,
            DeviceName = deviceName
        };

        var response = new AuthResponseDto(
            accessToken,
            accessExpiresAt,
            rawRefreshToken,
            refreshExpiresAt,
            user.ToResponseDto());

        return (response, storedRefreshToken);
    }

    private static string HashToken(string token)
    {
        var bytes = SHA256.HashData(
            Encoding.UTF8.GetBytes(token));

        return Convert.ToHexString(bytes);
    }

    private static DateTimeOffset Min(
        DateTimeOffset first,
        DateTimeOffset second)
    {
        return first <= second ? first : second;
    }

    private static void ValidateRegistration(RegisterDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.DisplayName) ||
            dto.DisplayName.Trim().Length > 100)
        {
            throw new ArgumentException("Display name is required and must not exceed 100 characters.");
        }

        if (string.IsNullOrWhiteSpace(dto.Email) ||
            dto.Email.Length > 255 ||
            !System.Net.Mail.MailAddress.TryCreate(dto.Email.Trim(), out var address) ||
            !string.Equals(address.Address, dto.Email.Trim(), StringComparison.OrdinalIgnoreCase))
        {
            throw new ArgumentException("A valid email address is required.");
        }

        if (string.IsNullOrEmpty(dto.Password) ||
            dto.Password.Length < 12 ||
            dto.Password.Length > 128)
        {
            throw new ArgumentException("Password must be between 12 and 128 characters.");
        }
    }
}
