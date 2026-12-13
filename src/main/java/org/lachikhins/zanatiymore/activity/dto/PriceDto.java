// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.activity.dto;

import java.math.BigDecimal;

public record PriceDto(
        BigDecimal from,
        String currency,
        String unit,
        boolean free
) {
}
