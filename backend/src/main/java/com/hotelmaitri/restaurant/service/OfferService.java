package com.hotelmaitri.restaurant.service;

import com.hotelmaitri.restaurant.domain.entity.MenuItem;
import com.hotelmaitri.restaurant.domain.entity.Offer;
import com.hotelmaitri.restaurant.dto.RestaurantDtos;
import com.hotelmaitri.restaurant.exception.BusinessRuleException;
import com.hotelmaitri.restaurant.exception.ResourceNotFoundException;
import com.hotelmaitri.restaurant.repository.MenuItemRepository;
import com.hotelmaitri.restaurant.repository.OfferRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

@Service
public class OfferService {

    private final OfferRepository offerRepository;
    private final MenuItemRepository menuItemRepository;
    private final AuditLogService auditLogService;

    public OfferService(OfferRepository offerRepository, MenuItemRepository menuItemRepository, AuditLogService auditLogService) {
        this.offerRepository = offerRepository;
        this.menuItemRepository = menuItemRepository;
        this.auditLogService = auditLogService;
    }

    public List<RestaurantDtos.OfferResponse> getAllOffers() {
        return offerRepository.findAllByOrderByCreatedAtDesc().stream().map(this::toDto).toList();
    }

    public List<RestaurantDtos.OfferResponse> getActiveOffers() {
        return offerRepository.findCurrentlyActive(Instant.now()).stream().map(this::toDto).toList();
    }

    @Transactional
    public RestaurantDtos.OfferResponse createOffer(RestaurantDtos.OfferRequest req, String actor) {
        if (req.endDate().isBefore(req.startDate())) {
            throw new BusinessRuleException("Offer end date must be after start date");
        }
        if (req.code() != null && !req.code().isBlank() && offerRepository.findByCodeIgnoreCase(req.code().trim()).isPresent()) {
            throw new BusinessRuleException("Offer code already exists: " + req.code());
        }
        Offer offer = new Offer();
        applyFields(offer, req);
        Offer saved = offerRepository.save(offer);
        auditLogService.log(actor, "OFFER_CREATED", "OFFER", String.valueOf(saved.getId()), saved.getTitle());
        return toDto(saved);
    }

    @Transactional
    public RestaurantDtos.OfferResponse updateOffer(Long id, RestaurantDtos.OfferRequest req, String actor) {
        if (req.endDate().isBefore(req.startDate())) {
            throw new BusinessRuleException("Offer end date must be after start date");
        }
        Offer offer = offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Offer not found: " + id));
        applyFields(offer, req);
        Offer saved = offerRepository.save(offer);
        auditLogService.log(actor, "OFFER_UPDATED", "OFFER", String.valueOf(saved.getId()), saved.getTitle());
        return toDto(saved);
    }

    @Transactional
    public void deleteOffer(Long id, String actor) {
        Offer offer = offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Offer not found: " + id));
        offerRepository.delete(offer);
        auditLogService.log(actor, "OFFER_DELETED", "OFFER", String.valueOf(id), offer.getTitle());
    }

    private void applyFields(Offer offer, RestaurantDtos.OfferRequest req) {
        offer.setTitle(req.title().trim());
        offer.setDescription(req.description());
        offer.setCode(req.code() != null && !req.code().isBlank() ? req.code().trim().toUpperCase() : null);
        offer.setDiscountType(req.discountType());
        offer.setDiscountValue(req.discountValue());
        offer.setMinOrderAmount(req.minOrderAmount() != null ? req.minOrderAmount() : BigDecimal.ZERO);
        if (req.applicableItemId() != null) {
            MenuItem item = menuItemRepository.findById(req.applicableItemId())
                    .orElseThrow(() -> new ResourceNotFoundException("Applicable item not found: " + req.applicableItemId()));
            offer.setApplicableItem(item);
        } else {
            offer.setApplicableItem(null);
        }
        offer.setStartDate(req.startDate());
        offer.setEndDate(req.endDate());
        offer.setActive(req.active());
    }

    public RestaurantDtos.OfferResponse toDto(Offer o) {
        return new RestaurantDtos.OfferResponse(
                o.getId(),
                o.getTitle(),
                o.getDescription(),
                o.getCode(),
                o.getDiscountType(),
                o.getDiscountValue(),
                o.getMinOrderAmount(),
                o.getApplicableItem() != null ? o.getApplicableItem().getId() : null,
                o.getApplicableItem() != null ? o.getApplicableItem().getName() : null,
                o.getStartDate(),
                o.getEndDate(),
                o.isActive()
        );
    }
}
