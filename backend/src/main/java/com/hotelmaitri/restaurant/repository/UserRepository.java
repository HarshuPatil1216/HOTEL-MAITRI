package com.hotelmaitri.restaurant.repository;

import com.hotelmaitri.restaurant.domain.entity.User;
import com.hotelmaitri.restaurant.domain.enums.RoleName;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsernameIgnoreCase(String username);
    boolean existsByUsernameIgnoreCase(String username);
    boolean existsByEmailIgnoreCase(String email);
    List<User> findByRole_NameAndActiveTrue(RoleName roleName);
    List<User> findAllByOrderByCreatedAtDesc();
}
