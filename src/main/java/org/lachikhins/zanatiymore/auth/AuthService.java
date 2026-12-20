// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.auth;

import lombok.RequiredArgsConstructor;
import org.lachikhins.zanatiymore.auth.dto.LoginRequest;
import org.lachikhins.zanatiymore.auth.dto.RefreshRequest;
import org.lachikhins.zanatiymore.auth.dto.RegisterRequest;
import org.lachikhins.zanatiymore.auth.dto.TokenResponse;
import org.lachikhins.zanatiymore.common.exception.ConflictException;
import org.lachikhins.zanatiymore.common.exception.ForbiddenException;
import org.lachikhins.zanatiymore.common.exception.UnauthorizedException;
import org.lachikhins.zanatiymore.user.User;
import org.lachikhins.zanatiymore.user.UserRepository;
import org.lachikhins.zanatiymore.user.dto.UserResponse;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Transactional
    public UserResponse register(RegisterRequest request) {
        String email = request.email().toLowerCase(Locale.ROOT);
        if (org.lachikhins.zanatiymore.common.MailDelivery.ADMIN.equals(email) || userRepository.existsByEmail(email)) {
            throw new ConflictException("Email is already registered");
        }
        User.Role role = parseRole(request.role());

        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(role);
        user.setFirstName(request.firstName());
        user.setLastName(request.lastName());
        user.setPhone(request.phone());
        userRepository.save(user);

        return toResponse(user);
    }

    @Transactional
    public TokenResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email().toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password");
        }
        return issueTokens(user);
    }

    @Transactional
    public TokenResponse refresh(RefreshRequest request) {
        String hash = jwtService.hashToken(request.refreshToken());
        RefreshToken stored = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new UnauthorizedException("Invalid refresh token"));
        if (stored.isRevoked() || stored.getExpiresAt().isBefore(Instant.now())) {
            throw new UnauthorizedException("Refresh token expired or revoked");
        }
        stored.setRevoked(true);
        refreshTokenRepository.save(stored);
        return issueTokens(stored.getUser());
    }

    @Transactional
    public void logout(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            return;
        }
        String hash = jwtService.hashToken(refreshToken);
        refreshTokenRepository.findByTokenHash(hash).ifPresent(token -> {
            token.setRevoked(true);
            refreshTokenRepository.save(token);
        });
    }

    private TokenResponse issueTokens(User user) {
        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = jwtService.generateRefreshToken();

        RefreshToken entity = new RefreshToken();
        entity.setUser(user);
        entity.setTokenHash(jwtService.hashToken(refreshToken));
        entity.setExpiresAt(Instant.now().plusSeconds(jwtService.getRefreshExpirationSeconds()));
        entity.setRevoked(false);
        refreshTokenRepository.save(entity);

        return new TokenResponse(accessToken, refreshToken, jwtService.getAccessExpirationSeconds());
    }

    private User.Role parseRole(String role) {
        if (role == null || role.isBlank()) {
            return User.Role.USER;
        }
        try {
            User.Role parsed = User.Role.valueOf(role.toUpperCase(Locale.ROOT));
            if (parsed == User.Role.ADMIN) {
                throw new ForbiddenException("Cannot self-register as ADMIN");
            }
            return parsed;
        } catch (IllegalArgumentException e) {
            throw new ForbiddenException("Unknown role: " + role);
        }
    }

    private UserResponse toResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getEmail(),
                user.getRole().name(),
                user.getFirstName(),
                user.getLastName(),
                user.getPhone()
        );
    }
}
