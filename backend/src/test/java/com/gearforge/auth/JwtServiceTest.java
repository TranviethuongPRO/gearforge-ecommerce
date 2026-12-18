package com.gearforge.auth;

import com.gearforge.user.Role;
import com.gearforge.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    private static final String TEST_SECRET = "gearforge-test-jwt-secret-key-at-least-32-bytes-long";
    private static final String OTHER_SECRET = "another-different-jwt-secret-key-at-least-32-bytes";

    private JwtService jwtService;
    private User sampleUser;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService(TEST_SECRET, 1_800_000L, 604_800_000L);
        sampleUser = User.builder()
                .id(UUID.randomUUID())
                .email("gamer@gearforge.vn")
                .fullName("Nguyen Van A")
                .role(Role.CUSTOMER)
                .active(true)
                .build();
    }

    @Test
    void generateAndValidateAccessToken() {
        String token = jwtService.generateAccessToken(sampleUser);

        assertThat(token).isNotBlank();
        assertThat(jwtService.isValid(token)).isTrue();

        CustomUserDetails details = jwtService.extractUserDetails(token);
        assertThat(details.getId()).isEqualTo(sampleUser.getId());
        assertThat(details.getEmail()).isEqualTo(sampleUser.getEmail());
        assertThat(details.getRole()).isEqualTo(Role.CUSTOMER);
        assertThat(details.getAuthorities())
                .extracting("authority")
                .containsExactly("ROLE_CUSTOMER");
    }

    @Test
    void invalidOrTamperedTokenReturnsFalse() {
        JwtService otherService = new JwtService(OTHER_SECRET, 1_800_000L, 604_800_000L);
        String tokenFromOtherKey = otherService.generateAccessToken(sampleUser);

        assertThat(jwtService.isValid(tokenFromOtherKey)).isFalse();
        assertThat(jwtService.isValid("not.a.jwt")).isFalse();
        assertThat(jwtService.isValid("")).isFalse();
    }

    @Test
    void expiredTokenReturnsFalse() {
        JwtService expiredJwtService = new JwtService(TEST_SECRET, -1_000L, 604_800_000L);
        String expiredToken = expiredJwtService.generateAccessToken(sampleUser);

        assertThat(jwtService.isValid(expiredToken)).isFalse();
    }
}
