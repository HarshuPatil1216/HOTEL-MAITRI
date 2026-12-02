package com.hotelmaitri.restaurant.repository;

import com.hotelmaitri.restaurant.domain.entity.MenuCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MenuCategoryRepository extends JpaRepository<MenuCategory, Long> {
    List<MenuCategory> findByActiveTrueOrderBySortOrderAscNameAsc();
    List<MenuCategory> findAllByOrderBySortOrderAscNameAsc();
    boolean existsByNameIgnoreCase(String name);
}
