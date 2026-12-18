package com.gearforge.user.dto;

import com.gearforge.user.Address;

import java.time.Instant;
import java.util.UUID;

public record AddressResponse(
        UUID id,
        String recipientName,
        String phone,
        String province,
        String district,
        String ward,
        String streetAddress,
        boolean isDefault,
        Instant createdAt
) {
    public static AddressResponse from(Address address) {
        return new AddressResponse(
                address.getId(),
                address.getRecipientName(),
                address.getPhone(),
                address.getProvince(),
                address.getDistrict(),
                address.getWard(),
                address.getStreetAddress(),
                address.isDefault(),
                address.getCreatedAt()
        );
    }
}
