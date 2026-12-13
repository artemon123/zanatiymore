// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.organization.dto;

import java.util.List;

public record OrganizationResponse(
        Long id,
        String slug,
        String name,
        String type,
        String description,
        String address,
        Double lat,
        Double lng,
        String phone,
        String email,
        String website,
        String logoUrl,
        List<String> photos,
        boolean verified
) {
}
