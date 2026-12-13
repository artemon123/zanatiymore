// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.schedule.dto;

import java.time.LocalDate;

public record ScheduleResponse(
        Long id,
        Long activityId,
        String type,
        Integer weekday,
        LocalDate date,
        String startTime,
        String endTime,
        int seatsTotal,
        int seatsAvailable,
        boolean active
) {
}
