package com.hotelmaitri.restaurant.controller;

import com.hotelmaitri.restaurant.dto.AuthDtos;
import com.hotelmaitri.restaurant.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public AuthDtos.AuthResponse login(@Valid @RequestBody AuthDtos.LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/pin-login")
    public AuthDtos.AuthResponse pinLogin(@Valid @RequestBody AuthDtos.PinLoginRequest request) {
        return authService.pinLogin(request);
    }

    @GetMapping("/me")
    public AuthDtos.UserProfileResponse me(Authentication authentication) {
        return authService.getProfile(authentication.getName());
    }
}
