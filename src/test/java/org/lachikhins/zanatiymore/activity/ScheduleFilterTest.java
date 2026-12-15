// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.activity;

import org.junit.jupiter.api.Test;
import org.lachikhins.zanatiymore.common.exception.BadRequestException;
import org.lachikhins.zanatiymore.schedule.Schedule;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;

import static org.junit.jupiter.api.Assertions.*;

class ScheduleFilterTest {
    @Test
    void matchesOnlyOverlappingSlotsOnChosenDate() {
        Schedule slot = new Schedule();
        slot.setType(Schedule.Type.ONE_TIME);
        slot.setDate(LocalDate.parse("2026-12-14"));
        slot.setStartTime(LocalTime.of(10, 0));
        slot.setEndTime(LocalTime.of(11, 0));
        assertTrue(ActivityService.scheduleFilter("2026-12-14", "10:30", "12:00").test(slot));
        assertFalse(ActivityService.scheduleFilter("2026-12-15", "10:30", "12:00").test(slot));
        assertFalse(ActivityService.scheduleFilter("2026-12-14", "09:00", "10:00").test(slot));
        assertFalse(ActivityService.scheduleFilter("2026-12-14", "11:00", "12:00").test(slot));
        slot.setType(Schedule.Type.RECURRING);
        slot.setWeekday(0);
        assertTrue(ActivityService.scheduleFilter("2026-12-21", "10:00", "11:00").test(slot));
        assertFalse(ActivityService.scheduleFilter("2026-12-22", "10:00", "11:00").test(slot));
    }

    @Test
    void presetsUseMoscowDate() {
        Schedule slot = new Schedule();
        slot.setType(Schedule.Type.ONE_TIME);
        slot.setDate(LocalDate.now(ZoneId.of("Europe/Moscow")).plusDays(1));
        assertFalse(ActivityService.scheduleFilter("today", null, null).test(slot));
        assertTrue(ActivityService.scheduleFilter("tomorrow", null, null).test(slot));
    }

    @Test
    void validatesDateAndTimeRange() {
        assertThrows(BadRequestException.class, () -> ActivityService.scheduleFilter("2026-02-30", null, null));
        assertThrows(BadRequestException.class, () -> ActivityService.scheduleFilter("today", "12:00", "11:00"));
        assertThrows(BadRequestException.class, () -> ActivityService.scheduleFilter("today", "10:00", null));
    }
}