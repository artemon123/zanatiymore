// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.booking;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    List<Booking> findByUserIdOrderByCreatedAtDesc(Long userId);

    @Query("""
            select b from Booking b
            join b.activity a
            where a.organization.id = :organizationId
            order by b.createdAt desc
            """)
    List<Booking> findAllByOrganizationId(@Param("organizationId") Long organizationId);

    boolean existsByUserIdAndActivityIdAndStatusIn(Long userId, Long activityId, List<Booking.Status> statuses);

    boolean existsByUserIdAndScheduleIdAndStatusIn(Long userId, Long scheduleId, List<Booking.Status> statuses);
}
