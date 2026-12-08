package org.lachikhins.zanatiymore.booking.dto;

import jakarta.validation.constraints.NotNull;

public record CreateBookingRequest(
        @NotNull Long activityId,
        Long scheduleId,
        String comment
) {
}
