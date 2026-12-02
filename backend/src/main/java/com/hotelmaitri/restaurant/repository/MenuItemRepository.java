package com.hotelmaitri.restaurant.repository;

import com.hotelmaitri.restaurant.domain.entity.MenuItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MenuItemRepository extends JpaRepository<MenuItem, Long> {
    List<MenuItem> findByCategory_ActiveTrueOrderByCategory_SortOrderAscNameAsc();
    List<MenuItem> findByCategory_IdOrderByNameAsc(Long categoryId);
    List<MenuItem> findAllByOrderByCategory_SortOrderAscNameAsc();
}
