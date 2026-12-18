package com.gearforge.auth.dto;

import com.gearforge.user.dto.UserProfileResponse;

public record AuthResponse(
        String accessToken,
        String refreshToken,
        UserProfileResponse user
) {}
