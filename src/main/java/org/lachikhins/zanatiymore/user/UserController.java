// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
package org.lachikhins.zanatiymore.user;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.lachikhins.zanatiymore.security.SecurityUtils;
import org.lachikhins.zanatiymore.user.dto.UpdateUserRequest;
import org.lachikhins.zanatiymore.user.dto.UserResponse;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    public UserResponse me() {
        return userService.getMe(SecurityUtils.currentUserId());
    }

    @PatchMapping("/me")
    public UserResponse updateMe(@Valid @RequestBody UpdateUserRequest request) {
        return userService.updateMe(SecurityUtils.currentUserId(), request);
    }
}
