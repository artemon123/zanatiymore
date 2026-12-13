// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.schedule;

import lombok.RequiredArgsConstructor;
import org.lachikhins.zanatiymore.activity.Activity;
import org.lachikhins.zanatiymore.activity.ActivityRepository;
import org.lachikhins.zanatiymore.common.exception.BadRequestException;
import org.lachikhins.zanatiymore.common.exception.ForbiddenException;
import org.lachikhins.zanatiymore.common.exception.NotFoundException;
import org.lachikhins.zanatiymore.schedule.dto.CreateScheduleRequest;
import org.lachikhins.zanatiymore.schedule.dto.ScheduleResponse;
import org.lachikhins.zanatiymore.schedule.dto.UpdateScheduleRequest;
import org.lachikhins.zanatiymore.security.SecurityUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ScheduleService {

    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm");

    private final ScheduleRepository scheduleRepository;
    private final ActivityRepository activityRepository;

    @Transactional(readOnly = true)
    public List<ScheduleResponse> listByActivity(Long activityId) {
        return scheduleRepository.findByActivityIdOrderByStartTimeAsc(activityId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ScheduleResponse create(Long userId, Long activityId, CreateScheduleRequest request) {
        Activity activity = activityRepository.findById(activityId)
                .orElseThrow(() -> new NotFoundException("Activity not found"));
        assertOwner(activity, userId);

        Schedule.Type type = parseType(request.type());
        validateTypeFields(type, request.weekday(), request.date());

        Schedule schedule = new Schedule();
        schedule.setActivity(activity);
        schedule.setType(type);
        schedule.setWeekday(request.weekday());
        schedule.setDate(request.date());
        schedule.setStartTime(LocalTime.parse(request.startTime(), TIME));
        schedule.setEndTime(LocalTime.parse(request.endTime(), TIME));
        schedule.setSeatsTotal(request.seatsTotal());
        schedule.setSeatsAvailable(request.seatsTotal());
        schedule.setActive(true);

        return toResponse(scheduleRepository.save(schedule));
    }

    @Transactional
    public ScheduleResponse update(Long userId, Long scheduleId, UpdateScheduleRequest request) {
        Schedule schedule = scheduleRepository.findById(scheduleId)
                .orElseThrow(() -> new NotFoundException("Schedule not found"));
        assertOwner(schedule.getActivity(), userId);

        if (request.weekday() != null) schedule.setWeekday(request.weekday());
        if (request.date() != null) schedule.setDate(request.date());
        if (request.startTime() != null) schedule.setStartTime(LocalTime.parse(request.startTime(), TIME));
        if (request.endTime() != null) schedule.setEndTime(LocalTime.parse(request.endTime(), TIME));
        if (request.seatsTotal() != null) {
            int diff = request.seatsTotal() - schedule.getSeatsTotal();
            schedule.setSeatsTotal(request.seatsTotal());
            schedule.setSeatsAvailable(Math.max(0, schedule.getSeatsAvailable() + diff));
        }
        if (request.active() != null) schedule.setActive(request.active());

        validateTypeFields(schedule.getType(), schedule.getWeekday(), schedule.getDate());
        return toResponse(scheduleRepository.save(schedule));
    }

    @Transactional
    public void delete(Long userId, Long scheduleId) {
        Schedule schedule = scheduleRepository.findById(scheduleId)
                .orElseThrow(() -> new NotFoundException("Schedule not found"));
        assertOwner(schedule.getActivity(), userId);
        scheduleRepository.delete(schedule);
    }

    private void validateTypeFields(Schedule.Type type, Integer weekday, java.time.LocalDate date) {
        if (type == Schedule.Type.RECURRING && weekday == null) {
            throw new BadRequestException("weekday is required for RECURRING schedule");
        }
        if (type == Schedule.Type.ONE_TIME && date == null) {
            throw new BadRequestException("date is required for ONE_TIME schedule");
        }
    }

    private Schedule.Type parseType(String type) {
        try {
            return Schedule.Type.valueOf(type.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid schedule type");
        }
    }

    private void assertOwner(Activity activity, Long userId) {
        boolean admin = "ADMIN".equalsIgnoreCase(SecurityUtils.currentRole());
        if (!admin && !activity.getOrganization().getOwner().getId().equals(userId)) {
            throw new ForbiddenException("Not the owner of this activity");
        }
    }

    private ScheduleResponse toResponse(Schedule s) {
        return new ScheduleResponse(
                s.getId(),
                s.getActivity().getId(),
                s.getType().name(),
                s.getWeekday(),
                s.getDate(),
                s.getStartTime().format(TIME),
                s.getEndTime().format(TIME),
                s.getSeatsTotal(),
                s.getSeatsAvailable(),
                s.isActive()
        );
    }
}
