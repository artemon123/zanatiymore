package org.lachikhins.zanatiymore.activity;

import lombok.RequiredArgsConstructor;
import org.lachikhins.zanatiymore.activity.dto.ActivityDetailResponse;
import org.lachikhins.zanatiymore.activity.dto.ActivityListItemResponse;
import org.lachikhins.zanatiymore.activity.dto.CreateActivityRequest;
import org.lachikhins.zanatiymore.activity.dto.UpdateActivityRequest;
import org.lachikhins.zanatiymore.common.api.PageResponse;
import org.lachikhins.zanatiymore.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/v1/activities")
@RequiredArgsConstructor
public class ActivityController {

    private final ActivityService activityService;

    @GetMapping
    public PageResponse<ActivityListItemResponse> list(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long tagId,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String age,
            @RequestParam(required = false) BigDecimal priceMin,
            @RequestParam(required = false) BigDecimal priceMax,
            @RequestParam(required = false, defaultValue = "false") boolean freeOnly,
            @RequestParam(required = false, defaultValue = "false") boolean hasTrial,
            @RequestParam(required = false, defaultValue = "false") boolean allowsSingle,
            @RequestParam(required = false, defaultValue = "false") boolean hasSeats,
            @RequestParam(required = false) String when,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng,
            @RequestParam(required = false) Double radiusKm,
            @RequestParam(required = false) String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        ActivityFilter filter = new ActivityFilter(categoryId, tagId, q, age, priceMin, priceMax, freeOnly,
                hasTrial, allowsSingle, hasSeats, when, lat, lng, radiusKm, sort, page, size);
        return activityService.list(filter);
    }

    @GetMapping("/{id}")
    public ActivityDetailResponse get(@PathVariable Long id) {
        return activityService.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
    public ActivityDetailResponse create(@RequestBody CreateActivityRequest request) {
        return activityService.create(SecurityUtils.currentUserId(), request);
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
    public ActivityDetailResponse update(@PathVariable Long id, @RequestBody UpdateActivityRequest request) {
        return activityService.update(SecurityUtils.currentUserId(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('ORGANIZER','ADMIN')")
    public void delete(@PathVariable Long id) {
        activityService.delete(SecurityUtils.currentUserId(), id);
    }
}
