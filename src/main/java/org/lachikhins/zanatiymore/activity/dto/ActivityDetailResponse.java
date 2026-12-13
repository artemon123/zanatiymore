// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.activity.dto;

import org.lachikhins.zanatiymore.taxonomy.dto.TaxonomyResponse;

import java.util.List;

public record ActivityDetailResponse(
        Long id,
        Long organizationId,
        String organizationSlug,
        String organizationName,
        String title,
        String type,
        String description,
        String address,
        String city,
        Double lat,
        Double lng,
        List<TaxonomyResponse> taxonomies,
        String primaryCategory,
        AgeDto age,
        PriceDto price,
        boolean hasTrial,
        boolean allowsSingle,
        boolean canComeAlone,
        String color,
        String status,
        List<String> times,
        int seatsAvailable
) {
}
