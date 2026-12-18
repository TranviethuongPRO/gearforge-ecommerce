package com.gearforge.user;

import com.gearforge.auth.CustomUserDetails;
import com.gearforge.common.dto.ApiResponse;
import com.gearforge.user.dto.AddressRequest;
import com.gearforge.user.dto.AddressResponse;
import com.gearforge.user.dto.UpdateProfileRequest;
import com.gearforge.user.dto.UserProfileResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/users/me")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping
    public ApiResponse<UserProfileResponse> getProfile(@AuthenticationPrincipal CustomUserDetails principal) {
        return ApiResponse.ok(userService.getProfile(principal.getId()));
    }

    @PutMapping
    public ApiResponse<UserProfileResponse> updateProfile(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        return ApiResponse.ok("Cập nhật thông tin thành công", userService.updateProfile(principal.getId(), request));
    }

    @GetMapping("/addresses")
    public ApiResponse<List<AddressResponse>> getAddresses(@AuthenticationPrincipal CustomUserDetails principal) {
        return ApiResponse.ok(userService.getAddresses(principal.getId()));
    }

    @PostMapping("/addresses")
    public ResponseEntity<ApiResponse<AddressResponse>> createAddress(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody AddressRequest request
    ) {
        AddressResponse created = userService.createAddress(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Thêm địa chỉ thành công", created));
    }

    @PutMapping("/addresses/{id}")
    public ApiResponse<AddressResponse> updateAddress(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable UUID id,
            @Valid @RequestBody AddressRequest request
    ) {
        return ApiResponse.ok(
                "Cập nhật địa chỉ thành công",
                userService.updateAddress(principal.getId(), id, request)
        );
    }

    @DeleteMapping("/addresses/{id}")
    public ApiResponse<Void> deleteAddress(
            @AuthenticationPrincipal CustomUserDetails principal,
            @PathVariable UUID id
    ) {
        userService.deleteAddress(principal.getId(), id);
        return ApiResponse.ok("Xóa địa chỉ thành công", null);
    }
}
