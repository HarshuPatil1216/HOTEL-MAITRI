package com.hotelmaitri.restaurant.service;

import com.hotelmaitri.restaurant.domain.entity.Role;
import com.hotelmaitri.restaurant.domain.entity.User;
import com.hotelmaitri.restaurant.dto.RestaurantDtos;
import com.hotelmaitri.restaurant.exception.BusinessRuleException;
import com.hotelmaitri.restaurant.exception.ResourceNotFoundException;
import com.hotelmaitri.restaurant.repository.RoleRepository;
import com.hotelmaitri.restaurant.repository.StaffActivityRepository;
import com.hotelmaitri.restaurant.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class StaffService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final StaffActivityRepository activityRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    public StaffService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            StaffActivityRepository activityRepository,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.activityRepository = activityRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
    }

    public List<RestaurantDtos.StaffResponse> getAllStaff() {
        return userRepository.findAllByOrderByCreatedAtDesc().stream().map(this::toDto).toList();
    }

    @Transactional
    public RestaurantDtos.StaffResponse createStaff(RestaurantDtos.StaffCreateRequest req, String actor) {
        String uname = req.username().trim().toLowerCase();
        if (userRepository.existsByUsernameIgnoreCase(uname)) {
            throw new BusinessRuleException("Username already taken: " + uname);
        }
        if (req.email() != null && !req.email().isBlank() && userRepository.existsByEmailIgnoreCase(req.email().trim())) {
            throw new BusinessRuleException("Email already registered: " + req.email());
        }
        Role role = roleRepository.findByName(req.role())
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + req.role()));

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setUsername(uname);
        user.setEmail(req.email() != null && !req.email().isBlank() ? req.email().trim() : null);
        user.setPhone(req.phone());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        if (req.pin() != null && !req.pin().isBlank()) {
            user.setPinHash(passwordEncoder.encode(req.pin().trim()));
        }
        user.setRole(role);
        user.setActive(req.active());

        User saved = userRepository.save(user);
        auditLogService.log(actor, "STAFF_CREATED", "USER", String.valueOf(saved.getId()),
                "Created " + saved.getRole().getName() + " user " + saved.getUsername());
        return toDto(saved);
    }

    @Transactional
    public RestaurantDtos.StaffResponse updateStaff(Long id, RestaurantDtos.StaffUpdateRequest req, String actor) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Staff user not found: " + id));
        Role role = roleRepository.findByName(req.role())
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + req.role()));

        if (user.getUsername().equalsIgnoreCase(actor) && !req.active()) {
            throw new BusinessRuleException("You cannot deactivate your own active Manager account");
        }

        user.setFullName(req.fullName().trim());
        user.setEmail(req.email() != null && !req.email().isBlank() ? req.email().trim() : null);
        user.setPhone(req.phone());
        user.setRole(role);
        user.setActive(req.active());

        if (req.newPassword() != null && !req.newPassword().isBlank()) {
            if (req.newPassword().length() < 6) {
                throw new BusinessRuleException("New password must be at least 6 characters");
            }
            user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        }
        if (req.newPin() != null && !req.newPin().isBlank()) {
            if (req.newPin().trim().length() < 4) {
                throw new BusinessRuleException("PIN must be at least 4 digits");
            }
            user.setPinHash(passwordEncoder.encode(req.newPin().trim()));
        }

        User saved = userRepository.save(user);
        auditLogService.log(actor, "STAFF_UPDATED", "USER", String.valueOf(saved.getId()),
                "Updated staff " + saved.getUsername() + " (role=" + saved.getRole().getName() + ", active=" + saved.isActive() + ")");
        return toDto(saved);
    }

    @Transactional
    public void deactivateOrRemoveStaff(Long id, String actor) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Staff user not found: " + id));
        if (user.getUsername().equalsIgnoreCase(actor)) {
            throw new BusinessRuleException("You cannot remove your own account");
        }
        user.setActive(false);
        userRepository.save(user);
        auditLogService.log(actor, "STAFF_DEACTIVATED", "USER", String.valueOf(id), "Deactivated " + user.getUsername());
    }

    public List<RestaurantDtos.StaffActivityResponse> getRecentActivity() {
        return activityRepository.findTop100ByOrderByCreatedAtDesc().stream()
                .map(a -> new RestaurantDtos.StaffActivityResponse(
                        a.getId(),
                        a.getUsername(),
                        a.getActionType(),
                        a.getEntityType(),
                        a.getEntityId(),
                        a.getDetails(),
                        a.getCreatedAt()
                )).toList();
    }

    private RestaurantDtos.StaffResponse toDto(User u) {
        return new RestaurantDtos.StaffResponse(
                u.getId(),
                u.getFullName(),
                u.getUsername(),
                u.getEmail(),
                u.getPhone(),
                u.getRole().getName(),
                u.getPinHash() != null && !u.getPinHash().isBlank(),
                u.isActive(),
                u.getCreatedAt()
        );
    }
}
