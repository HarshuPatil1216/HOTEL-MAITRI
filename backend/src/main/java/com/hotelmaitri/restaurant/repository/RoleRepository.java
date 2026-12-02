package com.hotelmaitri.restaurant.repository;

import com.hotelmaitri.restaurant.domain.entity.Role;
import com.hotelmaitri.restaurant.domain.enums.RoleName;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface RoleRepository extends JpaRepository<Role, Long> {
    Optional<Role> findByName(RoleName name);
}
