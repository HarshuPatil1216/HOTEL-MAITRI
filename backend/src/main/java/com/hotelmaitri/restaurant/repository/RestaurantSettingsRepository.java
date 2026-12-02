package com.hotelmaitri.restaurant.repository;

import com.hotelmaitri.restaurant.domain.entity.RestaurantSettings;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RestaurantSettingsRepository extends JpaRepository<RestaurantSettings, Long> {
}
