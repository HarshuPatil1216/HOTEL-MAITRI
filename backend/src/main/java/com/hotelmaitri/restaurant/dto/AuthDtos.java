package com.hotelmaitri.restaurant.dto;

import com.hotelmaitri.restaurant.domain.enums.RoleName;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {
    private AuthDtos() {}

    public record LoginRequest(
            @NotBlank(message = "Username is required") String username,
            @NotBlank(message = "Password is required") String password
    ) {}

    public record PinLoginRequest(
            @NotBlank(message = "Username is required") String username,
            @NotBlank(message = "PIN is required") @Size(min = 4, max = 8) String pin
    ) {}

    public record AuthResponse(
            String token,
            Long userId,
            String username,
            String fullName,
            RoleName role
    ) {}

    public record UserProfileResponse(
            Long id,
            String fullName,
            String username,
            String email,
            String phone,
            RoleName role,
            boolean active
    ) {}
}
