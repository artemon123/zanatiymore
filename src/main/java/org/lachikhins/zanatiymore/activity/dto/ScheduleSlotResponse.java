// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.activity.dto;

public record ScheduleSlotResponse(
        Long id,
        String type,
        Integer weekday,
        String date,
        String startTime,
        String endTime,
        int seatsTotal,
        int seatsAvailable
) {
}
