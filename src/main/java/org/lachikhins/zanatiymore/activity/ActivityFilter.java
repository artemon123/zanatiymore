package org.lachikhins.zanatiymore.activity;

import java.math.BigDecimal;

public record ActivityFilter(
        Long categoryId,
        Long tagId,
        String q,
        String age,
        BigDecimal priceMin,
        BigDecimal priceMax,
        boolean freeOnly,
        boolean hasTrial,
        boolean allowsSingle,
        boolean hasSeats,
        String when,
        Double lat,
        Double lng,
        Double radiusKm,
        String sort,
        int page,
        int size
) {
}
