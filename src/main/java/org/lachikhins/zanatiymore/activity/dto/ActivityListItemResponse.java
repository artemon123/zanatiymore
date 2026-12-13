// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.activity.dto;

import org.lachikhins.zanatiymore.taxonomy.dto.TaxonomyResponse;

import java.util.List;

public record ActivityListItemResponse(
        Long id,
        Long organizationId,
        String organizationSlug,
        String organizationName,
        String title,
        String type,
        String address,
        String city,
        Double lat,
        Double lng,
        List<TaxonomyResponse> taxonomies,
        String primaryCategory,
        AgeDto age,
        PriceDto price,
        Double distanceKm,
        List<String> times,
        List<ScheduleSlotResponse> schedule,
        int seatsAvailable,
        String color
) {
}
