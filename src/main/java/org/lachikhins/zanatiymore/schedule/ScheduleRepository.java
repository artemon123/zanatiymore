// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.schedule;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ScheduleRepository extends JpaRepository<Schedule, Long> {

    List<Schedule> findByActivityIdOrderByStartTimeAsc(Long activityId);

    List<Schedule> findByActivityIdAndActiveTrueOrderByStartTimeAsc(Long activityId);

    List<Schedule> findByActivityIdInAndActiveTrue(List<Long> activityIds);
}
