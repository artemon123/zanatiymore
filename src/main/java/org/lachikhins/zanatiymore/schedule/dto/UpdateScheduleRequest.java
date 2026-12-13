// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.schedule.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

import java.time.LocalDate;

public record UpdateScheduleRequest(
        @Min(0) @Max(6) Integer weekday,
        LocalDate date,
        @Pattern(regexp = "\\d{2}:\\d{2}") String startTime,
        @Pattern(regexp = "\\d{2}:\\d{2}") String endTime,
        @Positive Integer seatsTotal,
        Boolean active
) {
}
