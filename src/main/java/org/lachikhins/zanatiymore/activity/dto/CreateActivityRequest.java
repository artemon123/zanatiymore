// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.activity.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record CreateActivityRequest(
        @NotNull Long organizationId,
        @NotEmpty List<Long> taxonomyIds,
        @NotBlank @Size(max = 255) String title,
        @Size(max = 150) String type,
        String description,
        @Size(max = 255) String address,
        @Size(max = 100) String city,
        Double lat,
        Double lng,
        @PositiveOrZero Integer minAge,
        boolean adultOnly,
        @PositiveOrZero BigDecimal priceFrom,
        @Size(max = 32) String priceUnit,
        boolean free,
        boolean hasTrial,
        boolean allowsSingle,
        boolean canComeAlone,
        @Size(max = 16) String color,
        String status
) {
}
