// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.organization;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.lachikhins.zanatiymore.activity.ActivityService;
import org.lachikhins.zanatiymore.activity.dto.ActivityListItemResponse;
import org.lachikhins.zanatiymore.booking.BookingService;
import org.lachikhins.zanatiymore.booking.dto.BookingResponse;
import org.lachikhins.zanatiymore.common.api.PageResponse;
import org.lachikhins.zanatiymore.organization.dto.CreateOrganizationRequest;
import org.lachikhins.zanatiymore.organization.dto.OrganizationResponse;
import org.lachikhins.zanatiymore.organization.dto.UpdateOrganizationRequest;
import org.lachikhins.zanatiymore.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/organizations")
@RequiredArgsConstructor
public class OrganizationController {

    private final OrganizationService organizationService;
    private final ActivityService activityService;
    private final BookingService bookingService;

    @GetMapping
    public PageResponse<OrganizationResponse> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return organizationService.list(page, size);
    }

    @GetMapping("/mine")
    public List<OrganizationResponse> mine() {
        return organizationService.listMine(SecurityUtils.currentUserId());
    }

    @GetMapping("/{slug}")
    public OrganizationResponse get(@PathVariable String slug) {
        return organizationService.getBySlug(slug);
    }

    @GetMapping("/{slug}/activities")
    public List<ActivityListItemResponse> activities(@PathVariable String slug) {
        return activityService.listByOrganizationSlug(slug);
    }

    @GetMapping("/{slug}/bookings")
    public List<BookingResponse> bookings(@PathVariable String slug) {
        return bookingService.listByOrganization(SecurityUtils.currentUserId(), slug);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
    public OrganizationResponse create(@Valid @RequestBody CreateOrganizationRequest request) {
        return organizationService.create(SecurityUtils.currentUserId(), request);
    }

    @PatchMapping("/{slug}")
    @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
    public OrganizationResponse update(@PathVariable String slug, @Valid @RequestBody UpdateOrganizationRequest request) {
        return organizationService.update(SecurityUtils.currentUserId(), slug, request);
    }
}
