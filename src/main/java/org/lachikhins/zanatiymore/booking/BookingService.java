// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.booking;

import lombok.RequiredArgsConstructor;
import org.lachikhins.zanatiymore.activity.Activity;
import org.lachikhins.zanatiymore.activity.ActivityRepository;
import org.lachikhins.zanatiymore.booking.dto.BookingResponse;
import org.lachikhins.zanatiymore.booking.dto.CreateBookingRequest;
import org.lachikhins.zanatiymore.common.exception.BadRequestException;
import org.lachikhins.zanatiymore.common.exception.ConflictException;
import org.lachikhins.zanatiymore.common.exception.ForbiddenException;
import org.lachikhins.zanatiymore.common.exception.NotFoundException;
import org.lachikhins.zanatiymore.organization.Organization;
import org.lachikhins.zanatiymore.organization.OrganizationRepository;
import org.lachikhins.zanatiymore.schedule.Schedule;
import org.lachikhins.zanatiymore.schedule.ScheduleRepository;
import org.lachikhins.zanatiymore.security.SecurityUtils;
import org.lachikhins.zanatiymore.user.User;
import org.lachikhins.zanatiymore.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BookingService {

    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm");
    private static final List<Booking.Status> ACTIVE_STATUSES = List.of(Booking.Status.PENDING, Booking.Status.CONFIRMED);

    private final BookingRepository bookingRepository;
    private final ActivityRepository activityRepository;
    private final ScheduleRepository scheduleRepository;
    private final UserRepository userRepository;
    private final OrganizationRepository organizationRepository;

    @Transactional
    public BookingResponse create(Long userId, CreateBookingRequest request) {
        Activity activity = activityRepository.findById(request.activityId())
                .orElseThrow(() -> new NotFoundException("Activity not found"));

        if (activity.getStatus() != Activity.Status.PUBLISHED) {
            throw new BadRequestException("Activity is not published");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found"));

        Schedule schedule = null;
        if (request.scheduleId() != null) {
            schedule = scheduleRepository.findById(request.scheduleId())
                    .orElseThrow(() -> new NotFoundException("Schedule not found"));
            if (!schedule.getActivity().getId().equals(activity.getId())) {
                throw new BadRequestException("Schedule does not belong to the activity");
            }
            if (schedule.getSeatsAvailable() <= 0) {
                throw new ConflictException("No seats available");
            }
            if (bookingRepository.existsByUserIdAndScheduleIdAndStatusIn(userId, schedule.getId(), ACTIVE_STATUSES)) {
                throw new ConflictException("You already have an active booking for this slot");
            }
        } else if (bookingRepository.existsByUserIdAndActivityIdAndStatusIn(userId, activity.getId(), ACTIVE_STATUSES)) {
            throw new ConflictException("You already have an active booking for this activity");
        }

        if (schedule != null) {
            schedule.setSeatsAvailable(schedule.getSeatsAvailable() - 1);
            scheduleRepository.save(schedule);
        }

        Booking booking = new Booking();
        booking.setUser(user);
        booking.setActivity(activity);
        booking.setSchedule(schedule);
        booking.setStatus(Booking.Status.PENDING);
        booking.setComment(request.comment());

        return toResponse(bookingRepository.save(booking));
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> listMine(Long userId) {
        return bookingRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> listByOrganization(Long userId, String slug) {
        Organization organization = organizationRepository.findBySlug(slug)
                .orElseThrow(() -> new NotFoundException("Organization not found"));
        assertOrganizationOwner(organization, userId);
        return bookingRepository.findAllByOrganizationId(organization.getId()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public BookingResponse cancel(Long userId, Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new NotFoundException("Booking not found"));
        if (!booking.getUser().getId().equals(userId)) {
            throw new ForbiddenException("Not your booking");
        }
        if (booking.getStatus() == Booking.Status.CANCELLED || booking.getStatus() == Booking.Status.COMPLETED) {
            throw new BadRequestException("Booking cannot be cancelled");
        }
        releaseSeat(booking);
        booking.setStatus(Booking.Status.CANCELLED);
        return toResponse(bookingRepository.save(booking));
    }

    @Transactional
    public BookingResponse updateStatus(Long userId, Long bookingId, String status) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new NotFoundException("Booking not found"));
        assertOrganizationOwner(booking.getActivity().getOrganization(), userId);

        Booking.Status newStatus;
        try {
            newStatus = Booking.Status.valueOf(status.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid booking status");
        }

        if ((newStatus == Booking.Status.CANCELLED)
                && booking.getStatus() != Booking.Status.CANCELLED
                && booking.getStatus() != Booking.Status.COMPLETED) {
            releaseSeat(booking);
        }

        booking.setStatus(newStatus);
        return toResponse(bookingRepository.save(booking));
    }

    private void releaseSeat(Booking booking) {
        if (booking.getSchedule() != null) {
            Schedule schedule = booking.getSchedule();
            schedule.setSeatsAvailable(Math.min(schedule.getSeatsTotal(), schedule.getSeatsAvailable() + 1));
            scheduleRepository.save(schedule);
        }
    }

    private void assertOrganizationOwner(Organization organization, Long userId) {
        boolean admin = "ADMIN".equalsIgnoreCase(SecurityUtils.currentRole());
        if (!admin && !organization.getOwner().getId().equals(userId)) {
            throw new ForbiddenException("Not the owner of this organization");
        }
    }

    private BookingResponse toResponse(Booking b) {
        return new BookingResponse(
                b.getId(),
                b.getUser().getId(),
                b.getActivity().getId(),
                b.getActivity().getTitle(),
                b.getActivity().getOrganization().getId(),
                b.getSchedule() == null ? null : b.getSchedule().getId(),
                b.getSchedule() == null ? null : b.getSchedule().getStartTime().format(TIME),
                b.getStatus().name(),
                b.getComment(),
                b.getCreatedAt()
        );
    }
}
