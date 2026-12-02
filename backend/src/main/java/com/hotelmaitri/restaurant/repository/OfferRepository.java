package com.hotelmaitri.restaurant.repository;

import com.hotelmaitri.restaurant.domain.entity.Offer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface OfferRepository extends JpaRepository<Offer, Long> {
    List<Offer> findAllByOrderByCreatedAtDesc();

    @Query("SELECT o FROM Offer o WHERE o.active = true AND o.startDate <= :now AND o.endDate >= :now ORDER BY o.createdAt DESC")
    List<Offer> findCurrentlyActive(@Param("now") Instant now);

    Optional<Offer> findByCodeIgnoreCase(String code);
}
