package com.gearforge.auth;

import com.gearforge.auth.dto.AuthResponse;
import com.gearforge.auth.dto.LoginRequest;
import com.gearforge.auth.dto.RefreshTokenRequest;
import com.gearforge.auth.dto.RegisterRequest;
import com.gearforge.common.exception.ConflictException;
import com.gearforge.common.exception.UnauthorizedException;
import com.gearforge.user.Role;
import com.gearforge.user.User;
import com.gearforge.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AuthService authService;

    private User activeUser;

    @BeforeEach
    void setUp() {
        activeUser = User.builder()
                .id(UUID.randomUUID())
                .email("user@gearforge.vn")
                .passwordHash("hashed-secret")
                .fullName("Nguyen Van A")
                .phone("0901234567")
                .role(Role.CUSTOMER)
                .active(true)
                .createdAt(Instant.now())
                .build();
    }

    @Test
    void registerCreatesUserAndIssuesTokens() {
        RegisterRequest request = new RegisterRequest("  User@GearForge.vn ", "secret123", " Nguyen Van A ", " 0901234567 ");

        when(userRepository.existsByEmailIgnoreCase("user@gearforge.vn")).thenReturn(false);
        when(passwordEncoder.encode("secret123")).thenReturn("hashed-secret");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(activeUser.getId());
            u.setCreatedAt(activeUser.getCreatedAt());
            return u;
        });
        when(jwtService.generateAccessToken(any(User.class))).thenReturn("access-jwt");
        when(jwtService.getRefreshExpirationMs()).thenReturn(604_800_000L);

        AuthResponse response = authService.register(request);

        assertThat(response.accessToken()).isEqualTo("access-jwt");
        assertThat(response.refreshToken()).isNotBlank();
        assertThat(response.user().email()).isEqualTo("user@gearforge.vn");
        assertThat(response.user().fullName()).isEqualTo("Nguyen Van A");
        assertThat(response.user().role()).isEqualTo(Role.CUSTOMER);

        verify(refreshTokenRepository).save(any(RefreshToken.class));
    }

    @Test
    void registerThrowsConflictWhenEmailAlreadyExists() {
        RegisterRequest request = new RegisterRequest("user@gearforge.vn", "secret123", "Nguyen Van A", null);
        when(userRepository.existsByEmailIgnoreCase("user@gearforge.vn")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(ConflictException.class);

        verify(userRepository, never()).save(any());
    }

    @Test
    void loginSucceedsWithValidCredentials() {
        LoginRequest request = new LoginRequest("USER@gearforge.vn", "secret123");
        when(userRepository.findByEmailIgnoreCase("user@gearforge.vn")).thenReturn(Optional.of(activeUser));
        when(passwordEncoder.matches("secret123", "hashed-secret")).thenReturn(true);
        when(jwtService.generateAccessToken(activeUser)).thenReturn("access-jwt");
        when(jwtService.getRefreshExpirationMs()).thenReturn(604_800_000L);

        AuthResponse response = authService.login(request);

        assertThat(response.accessToken()).isEqualTo("access-jwt");
        assertThat(response.refreshToken()).isNotBlank();
        assertThat(response.user().id()).isEqualTo(activeUser.getId());
    }

    @Test
    void loginThrowsUnauthorizedOnWrongPassword() {
        LoginRequest request = new LoginRequest("user@gearforge.vn", "wrong-pass");
        when(userRepository.findByEmailIgnoreCase("user@gearforge.vn")).thenReturn(Optional.of(activeUser));
        when(passwordEncoder.matches("wrong-pass", "hashed-secret")).thenReturn(false);

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void loginThrowsUnauthorizedWhenUserInactive() {
        activeUser.setActive(false);
        LoginRequest request = new LoginRequest("user@gearforge.vn", "secret123");
        when(userRepository.findByEmailIgnoreCase("user@gearforge.vn")).thenReturn(Optional.of(activeUser));

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void refreshRotatesTokenAndRevokesOldOne() {
        RefreshToken existing = RefreshToken.builder()
                .id(UUID.randomUUID())
                .user(activeUser)
                .token("old-refresh-token")
                .expiresAt(Instant.now().plusSeconds(3600))
                .revoked(false)
                .build();

        when(refreshTokenRepository.findByToken("old-refresh-token")).thenReturn(Optional.of(existing));
        when(jwtService.generateAccessToken(activeUser)).thenReturn("new-access-jwt");
        when(jwtService.getRefreshExpirationMs()).thenReturn(604_800_000L);

        AuthResponse response = authService.refresh(new RefreshTokenRequest("old-refresh-token"));

        assertThat(existing.isRevoked()).isTrue();
        assertThat(response.accessToken()).isEqualTo("new-access-jwt");
        assertThat(response.refreshToken()).isNotBlank().isNotEqualTo("old-refresh-token");

        ArgumentCaptor<RefreshToken> captor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository, org.mockito.Mockito.times(2)).save(captor.capture());
        assertThat(captor.getAllValues().get(0).isRevoked()).isTrue();
        assertThat(captor.getAllValues().get(1).isRevoked()).isFalse();
    }

    @Test
    void refreshThrowsUnauthorizedWhenTokenRevokedOrExpired() {
        RefreshToken revoked = RefreshToken.builder()
                .user(activeUser)
                .token("revoked-token")
                .expiresAt(Instant.now().plusSeconds(3600))
                .revoked(true)
                .build();
        when(refreshTokenRepository.findByToken("revoked-token")).thenReturn(Optional.of(revoked));

        assertThatThrownBy(() -> authService.refresh(new RefreshTokenRequest("revoked-token")))
                .isInstanceOf(UnauthorizedException.class);

        RefreshToken expired = RefreshToken.builder()
                .user(activeUser)
                .token("expired-token")
                .expiresAt(Instant.now().minusSeconds(60))
                .revoked(false)
                .build();
        when(refreshTokenRepository.findByToken("expired-token")).thenReturn(Optional.of(expired));

        assertThatThrownBy(() -> authService.refresh(new RefreshTokenRequest("expired-token")))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void logoutRevokesStoredRefreshToken() {
        RefreshToken stored = RefreshToken.builder()
                .user(activeUser)
                .token("active-token")
                .expiresAt(Instant.now().plusSeconds(3600))
                .revoked(false)
                .build();
        when(refreshTokenRepository.findByToken("active-token")).thenReturn(Optional.of(stored));

        authService.logout(new RefreshTokenRequest("active-token"));

        assertThat(stored.isRevoked()).isTrue();
        verify(refreshTokenRepository).save(stored);
    }
}
