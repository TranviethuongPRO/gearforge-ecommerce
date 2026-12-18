package com.gearforge.auth;

import com.gearforge.auth.dto.AuthResponse;
import com.gearforge.auth.dto.LoginRequest;
import com.gearforge.auth.dto.RefreshTokenRequest;
import com.gearforge.auth.dto.RegisterRequest;
import com.gearforge.common.dto.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> registerAccount(@Valid @RequestBody RegisterRequest body) {
        AuthResponse result = authService.register(body);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Đăng ký thành công", result));
    }

    @PostMapping("/login")
    public ApiResponse<AuthResponse> loginAccount(@Valid @RequestBody LoginRequest body) {
        return ApiResponse.ok("Đăng nhập thành công", authService.login(body));
    }

    @PostMapping("/refresh")
    public ApiResponse<AuthResponse> refreshSession(@Valid @RequestBody RefreshTokenRequest body) {
        return ApiResponse.ok("Làm mới phiên thành công", authService.refresh(body));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logoutAccount(@Valid @RequestBody RefreshTokenRequest body) {
        authService.logout(body);
        return ApiResponse.ok("Đăng xuất thành công", null);
    }
}
