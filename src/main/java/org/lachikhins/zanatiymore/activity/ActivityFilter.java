// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.activity;

import java.math.BigDecimal;
import java.util.List;

public record ActivityFilter(
        List<Long> categoryIds,
        Long tagId,
        String q,
        String city,
        String age,
        BigDecimal priceMin,
        BigDecimal priceMax,
        boolean freeOnly,
        boolean hasTrial,
        boolean allowsSingle,
        boolean hasSeats,
        String when,
        String timeFrom,
        String timeTo,
        Double lat,
        Double lng,
        Double radiusKm,
        String sort,
        int page,
        int size
) {
}
