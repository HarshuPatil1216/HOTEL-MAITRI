package com.hotelmaitri.restaurant.repository;

import com.hotelmaitri.restaurant.domain.entity.Feedback;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {
    List<Feedback> findAllByOrderByCreatedAtDesc();
    boolean existsBySession_Id(Long sessionId);
}
