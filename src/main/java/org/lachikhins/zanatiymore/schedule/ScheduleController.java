// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.schedule;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.lachikhins.zanatiymore.schedule.dto.CreateScheduleRequest;
import org.lachikhins.zanatiymore.schedule.dto.ScheduleResponse;
import org.lachikhins.zanatiymore.schedule.dto.UpdateScheduleRequest;
import org.lachikhins.zanatiymore.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class ScheduleController {

    private final ScheduleService scheduleService;

    @GetMapping("/api/v1/activities/{id}/schedule")
    public List<ScheduleResponse> list(@PathVariable Long id) {
        return scheduleService.listByActivity(id);
    }

    @PostMapping("/api/v1/activities/{id}/schedule")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
    public ScheduleResponse create(@PathVariable Long id, @Valid @RequestBody CreateScheduleRequest request) {
        return scheduleService.create(SecurityUtils.currentUserId(), id, request);
    }

    @PutMapping("/api/v1/schedule/{id}")
    @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
    public ScheduleResponse update(@PathVariable Long id, @Valid @RequestBody UpdateScheduleRequest request) {
        return scheduleService.update(SecurityUtils.currentUserId(), id, request);
    }

    @DeleteMapping("/api/v1/schedule/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
    public void delete(@PathVariable Long id) {
        scheduleService.delete(SecurityUtils.currentUserId(), id);
    }
}
