package com.gearforge.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AddressRequest(
        @NotBlank(message = "Tên người nhận không được để trống")
        @Size(max = 150)
        String recipientName,

        @NotBlank(message = "Số điện thoại không được để trống")
        @Size(max = 20)
        String phone,

        @NotBlank(message = "Tỉnh/Thành phố không được để trống")
        @Size(max = 100)
        String province,

        @NotBlank(message = "Quận/Huyện không được để trống")
        @Size(max = 100)
        String district,

        @NotBlank(message = "Phường/Xã không được để trống")
        @Size(max = 100)
        String ward,

        @NotBlank(message = "Địa chỉ cụ thể không được để trống")
        @Size(max = 255)
        String streetAddress,

        boolean isDefault
) {}
