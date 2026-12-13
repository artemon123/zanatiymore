// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.booking.dto;

import java.time.Instant;

public record BookingResponse(
        Long id,
        Long userId,
        Long activityId,
        String activityTitle,
        Long organizationId,
        Long scheduleId,
        String scheduleStartTime,
        String status,
        String comment,
        Instant createdAt
) {
}
