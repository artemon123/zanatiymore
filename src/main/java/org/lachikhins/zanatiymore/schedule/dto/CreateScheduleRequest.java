// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.schedule.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

import java.time.LocalDate;

public record CreateScheduleRequest(
        @NotBlank String type,
        @Min(0) @Max(6) Integer weekday,
        LocalDate date,
        @NotBlank @Pattern(regexp = "\\d{2}:\\d{2}") String startTime,
        @NotBlank @Pattern(regexp = "\\d{2}:\\d{2}") String endTime,
        @NotNull @Positive Integer seatsTotal
) {
}
