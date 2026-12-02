package com.hotelmaitri.restaurant.service;

import com.hotelmaitri.restaurant.domain.entity.Feedback;
import com.hotelmaitri.restaurant.domain.entity.RestaurantTable;
import com.hotelmaitri.restaurant.domain.entity.TableSession;
import com.hotelmaitri.restaurant.domain.enums.SessionStatus;
import com.hotelmaitri.restaurant.dto.RestaurantDtos;
import com.hotelmaitri.restaurant.exception.BusinessRuleException;
import com.hotelmaitri.restaurant.repository.FeedbackRepository;
import com.hotelmaitri.restaurant.repository.TableSessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class FeedbackService {

    private final FeedbackRepository feedbackRepository;
    private final TableSessionService tableSessionService;
    private final TableSessionRepository sessionRepository;

    public FeedbackService(
            FeedbackRepository feedbackRepository,
            TableSessionService tableSessionService,
            TableSessionRepository sessionRepository) {
        this.feedbackRepository = feedbackRepository;
        this.tableSessionService = tableSessionService;
        this.sessionRepository = sessionRepository;
    }

    @Transactional
    public RestaurantDtos.FeedbackResponse submitFeedback(RestaurantDtos.FeedbackRequest req) {
        RestaurantTable table = tableSessionService.getTableByQrToken(req.qrToken().trim());
        TableSession session = sessionRepository
                .findFirstByTable_IdAndStatusOrderByOpenedAtDesc(table.getId(), SessionStatus.ACTIVE)
                .orElseThrow(() -> new BusinessRuleException("No active dining session found for this table to rate."));

        if (feedbackRepository.existsBySession_Id(session.getId())) {
            throw new BusinessRuleException("Thank you! Feedback has already been submitted for this dining visit.");
        }

        Feedback fb = new Feedback();
        fb.setSession(session);
        fb.setTable(table);
        fb.setFoodRating(req.foodRating());
        fb.setServiceRating(req.serviceRating());
        fb.setOverallRating(req.overallRating());
        fb.setComment(req.comment());
        fb.setCustomerName(req.customerName());

        return toDto(feedbackRepository.save(fb));
    }

    public List<RestaurantDtos.FeedbackResponse> getAllFeedback() {
        return feedbackRepository.findAllByOrderByCreatedAtDesc().stream().map(this::toDto).toList();
    }

    private RestaurantDtos.FeedbackResponse toDto(Feedback f) {
        return new RestaurantDtos.FeedbackResponse(
                f.getId(),
                f.getSession().getId(),
                f.getTable().getTableNumber(),
                f.getFoodRating(),
                f.getServiceRating(),
                f.getOverallRating(),
                f.getComment(),
                f.getCustomerName(),
                f.getCreatedAt()
        );
    }
}
