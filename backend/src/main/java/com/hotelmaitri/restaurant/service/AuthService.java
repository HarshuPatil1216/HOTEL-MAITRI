package com.hotelmaitri.restaurant.service;

import com.hotelmaitri.restaurant.domain.entity.User;
import com.hotelmaitri.restaurant.domain.enums.RoleName;
import com.hotelmaitri.restaurant.dto.AuthDtos;
import com.hotelmaitri.restaurant.exception.ResourceNotFoundException;
import com.hotelmaitri.restaurant.repository.UserRepository;
import com.hotelmaitri.restaurant.security.JwtService;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuditLogService auditLogService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuditLogService auditLogService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.auditLogService = auditLogService;
    }

    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest request) {
        User user = userRepository.findByUsernameIgnoreCase(request.username().trim())
                .orElseThrow(() -> new BadCredentialsException("Invalid username or password"));

        if (!user.isActive()) {
            throw new BadCredentialsException("Account is deactivated. Contact Manager.");
        }
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid username or password");
        }

        String token = jwtService.generateToken(user);
        auditLogService.log(user.getUsername(), "STAFF_LOGIN", "USER", String.valueOf(user.getId()),
                "Logged in with password as " + user.getRole().getName());
        return new AuthDtos.AuthResponse(token, user.getId(), user.getUsername(), user.getFullName(), user.getRole().getName());
    }

    public AuthDtos.AuthResponse pinLogin(AuthDtos.PinLoginRequest request) {
        User user = userRepository.findByUsernameIgnoreCase(request.username().trim())
                .orElseThrow(() -> new BadCredentialsException("Invalid waiter username or PIN"));

        if (!user.isActive()) {
            throw new BadCredentialsException("Account is deactivated. Contact Manager.");
        }
        if (user.getRole().getName() != RoleName.WAITER && user.getRole().getName() != RoleName.MANAGER) {
            throw new BadCredentialsException("PIN login is only enabled for Waiter accounts");
        }
        if (user.getPinHash() == null || !passwordEncoder.matches(request.pin().trim(), user.getPinHash())) {
            throw new BadCredentialsException("Invalid waiter username or PIN");
        }

        String token = jwtService.generateToken(user);
        auditLogService.log(user.getUsername(), "WAITER_PIN_LOGIN", "USER", String.valueOf(user.getId()),
                "Logged in with PIN");
        return new AuthDtos.AuthResponse(token, user.getId(), user.getUsername(), user.getFullName(), user.getRole().getName());
    }

    public AuthDtos.UserProfileResponse getProfile(String username) {
        User user = userRepository.findByUsernameIgnoreCase(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return new AuthDtos.UserProfileResponse(
                user.getId(),
                user.getFullName(),
                user.getUsername(),
                user.getEmail(),
                user.getPhone(),
                user.getRole().getName(),
                user.isActive()
        );
    }
}
