// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.favorite;

import lombok.RequiredArgsConstructor;
import org.lachikhins.zanatiymore.activity.dto.ActivityListItemResponse;
import org.lachikhins.zanatiymore.security.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/favorites")
@RequiredArgsConstructor
public class FavoriteController {

    private final FavoriteService favoriteService;

    @GetMapping
    public List<ActivityListItemResponse> list() {
        return favoriteService.list(SecurityUtils.currentUserId());
    }

    @PostMapping("/{activityId}")
    @ResponseStatus(HttpStatus.CREATED)
    public void add(@PathVariable Long activityId) {
        favoriteService.add(SecurityUtils.currentUserId(), activityId);
    }

    @DeleteMapping("/{activityId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable Long activityId) {
        favoriteService.remove(SecurityUtils.currentUserId(), activityId);
    }
}
