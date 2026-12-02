package com.hotelmaitri.restaurant.config;

import com.hotelmaitri.restaurant.domain.entity.Role;
import com.hotelmaitri.restaurant.domain.entity.User;
import com.hotelmaitri.restaurant.domain.enums.RoleName;
import com.hotelmaitri.restaurant.repository.RoleRepository;
import com.hotelmaitri.restaurant.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.bootstrap.enabled:true}")
    private boolean bootstrapEnabled;
    @Value("${app.bootstrap.manager-username:manager}")
    private String managerUsername;
    @Value("${app.bootstrap.manager-password:}")
    private String managerPassword;
    @Value("${app.bootstrap.chef-username:chef}")
    private String chefUsername;
    @Value("${app.bootstrap.chef-password:}")
    private String chefPassword;
    @Value("${app.bootstrap.waiter-username:waiter}")
    private String waiterUsername;
    @Value("${app.bootstrap.waiter-password:}")
    private String waiterPassword;
    @Value("${app.bootstrap.waiter-pin:}")
    private String waiterPin;

    public DataInitializer(UserRepository userRepository, RoleRepository roleRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!bootstrapEnabled || userRepository.count() > 0) {
            return;
        }

        createBootstrapUser("Restaurant Manager", managerUsername, "manager@hotelmaitri.com", managerPassword, null, RoleName.MANAGER);
        createBootstrapUser("Head Chef", chefUsername, "chef@hotelmaitri.com", chefPassword, null, RoleName.CHEF);
        createBootstrapUser("Floor Waiter", waiterUsername, "waiter@hotelmaitri.com", waiterPassword, waiterPin, RoleName.WAITER);
    }

    private void createBootstrapUser(
            String fullName, String username, String email, String rawPassword, String rawPin, RoleName roleName) {
        if (rawPassword == null || rawPassword.isBlank()) {
            log.warn("Bootstrap skipped for {} ({}): password env var is not configured.", roleName, username);
            return;
        }
        Role role = roleRepository.findByName(roleName)
                .orElseThrow(() -> new IllegalStateException("Missing role in DB: " + roleName));
        User user = new User();
        user.setFullName(fullName);
        user.setUsername(username.trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        if (rawPin != null && !rawPin.isBlank()) {
            user.setPinHash(passwordEncoder.encode(rawPin.trim()));
        }
        user.setRole(role);
        user.setActive(true);
        userRepository.save(user);
        log.info("Bootstrapped initial {} user '{}'. Please change credentials after first login.", roleName, username);
    }
}
