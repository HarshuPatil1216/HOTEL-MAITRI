package com.hotelmaitri.restaurant.repository;

import com.hotelmaitri.restaurant.domain.entity.RestaurantTable;
import com.hotelmaitri.restaurant.domain.enums.TableStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface RestaurantTableRepository extends JpaRepository<RestaurantTable, Long> {
    List<RestaurantTable> findByActiveTrueOrderByTableNumberAsc();
    List<RestaurantTable> findAllByOrderByTableNumberAsc();
    Optional<RestaurantTable> findByQrTokenAndActiveTrue(String qrToken);
    boolean existsByTableNumber(Integer tableNumber);
    long countByActiveTrue();
    long countByActiveTrueAndStatus(TableStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM RestaurantTable t WHERE t.id = :id AND t.active = true")
    Optional<RestaurantTable> findActiveByIdForUpdate(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM RestaurantTable t WHERE t.qrToken = :qrToken AND t.active = true")
    Optional<RestaurantTable> findActiveByQrTokenForUpdate(@Param("qrToken") String qrToken);
}
