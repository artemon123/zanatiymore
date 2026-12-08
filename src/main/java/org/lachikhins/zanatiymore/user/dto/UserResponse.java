package org.lachikhins.zanatiymore.user.dto;

public record UserResponse(
        Long id,
        String email,
        String role,
        String firstName,
        String lastName,
        String phone
) {
}
