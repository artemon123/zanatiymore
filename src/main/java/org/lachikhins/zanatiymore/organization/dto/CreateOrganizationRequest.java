// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.organization.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreateOrganizationRequest(
        @Size(max = 150) String slug,
        @NotBlank @Size(max = 255) String name,
        @Size(max = 100) String type,
        String description,
        @Size(max = 255) String address,
        Double lat,
        Double lng,
        @Size(max = 32) String phone,
        @Size(max = 255) String email,
        @Size(max = 255) String website,
        @Size(max = 500) String logoUrl,
        List<String> photos
) {
}
