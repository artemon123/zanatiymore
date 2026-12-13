// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.activity.dto;

import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record UpdateActivityRequest(
        List<Long> taxonomyIds,
        @Size(max = 255) String title,
        @Size(max = 150) String type,
        String description,
        @Size(max = 255) String address,
        @Size(max = 100) String city,
        Double lat,
        Double lng,
        @PositiveOrZero Integer minAge,
        Boolean adultOnly,
        @PositiveOrZero BigDecimal priceFrom,
        @Size(max = 32) String priceUnit,
        Boolean free,
        Boolean hasTrial,
        Boolean allowsSingle,
        Boolean canComeAlone,
        @Size(max = 16) String color,
        String status
) {
}
