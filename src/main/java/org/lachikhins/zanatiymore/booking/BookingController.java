// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.booking;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.lachikhins.zanatiymore.booking.dto.BookingResponse;
import org.lachikhins.zanatiymore.booking.dto.CreateBookingRequest;
import org.lachikhins.zanatiymore.booking.dto.UpdateBookingStatusRequest;
import org.lachikhins.zanatiymore.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BookingResponse create(@Valid @RequestBody CreateBookingRequest request) {
        return bookingService.create(SecurityUtils.currentUserId(), request);
    }

    @GetMapping("/me")
    public List<BookingResponse> mine() {
        return bookingService.listMine(SecurityUtils.currentUserId());
    }

    @PatchMapping("/{id}/cancel")
    public BookingResponse cancel(@PathVariable Long id) {
        return bookingService.cancel(SecurityUtils.currentUserId(), id);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
    public BookingResponse updateStatus(@PathVariable Long id, @Valid @RequestBody UpdateBookingStatusRequest request) {
        return bookingService.updateStatus(SecurityUtils.currentUserId(), id, request.status());
    }
}
