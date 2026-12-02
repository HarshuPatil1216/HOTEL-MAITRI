package com.hotelmaitri.restaurant.repository;

import com.hotelmaitri.restaurant.domain.entity.StaffActivity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface StaffActivityRepository extends JpaRepository<StaffActivity, Long> {
    List<StaffActivity> findTop100ByOrderByCreatedAtDesc();
}
