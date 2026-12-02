package com.hotelmaitri.restaurant.controller;

import com.hotelmaitri.restaurant.dto.RestaurantDtos;
import com.hotelmaitri.restaurant.service.*;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/manager")
@PreAuthorize("hasRole('MANAGER')")
public class ManagerOperationsController {

    private final StaffService staffService;
    private final OfferService offerService;
    private final FeedbackService feedbackService;
    private final RestaurantSettingsService settingsService;

    public ManagerOperationsController(
            StaffService staffService,
            OfferService offerService,
            FeedbackService feedbackService,
            RestaurantSettingsService settingsService) {
        this.staffService = staffService;
        this.offerService = offerService;
        this.feedbackService = feedbackService;
        this.settingsService = settingsService;
    }

    @GetMapping("/staff")
    public List<RestaurantDtos.StaffResponse> getStaff() {
        return staffService.getAllStaff();
    }

    @PostMapping("/staff")
    public RestaurantDtos.StaffResponse createStaff(
            @Valid @RequestBody RestaurantDtos.StaffCreateRequest req, Authentication auth) {
        return staffService.createStaff(req, auth.getName());
    }

    @PutMapping("/staff/{id}")
    public RestaurantDtos.StaffResponse updateStaff(
            @PathVariable Long id,
            @Valid @RequestBody RestaurantDtos.StaffUpdateRequest req,
            Authentication auth) {
        return staffService.updateStaff(id, req, auth.getName());
    }

    @DeleteMapping("/staff/{id}")
    public void deactivateStaff(@PathVariable Long id, Authentication auth) {
        staffService.deactivateOrRemoveStaff(id, auth.getName());
    }

    @GetMapping("/activity")
    public List<RestaurantDtos.StaffActivityResponse> getActivity() {
        return staffService.getRecentActivity();
    }

    @GetMapping("/offers")
    public List<RestaurantDtos.OfferResponse> getOffers() {
        return offerService.getAllOffers();
    }

    @PostMapping("/offers")
    public RestaurantDtos.OfferResponse createOffer(
            @Valid @RequestBody RestaurantDtos.OfferRequest req, Authentication auth) {
        return offerService.createOffer(req, auth.getName());
    }

    @PutMapping("/offers/{id}")
    public RestaurantDtos.OfferResponse updateOffer(
            @PathVariable Long id,
            @Valid @RequestBody RestaurantDtos.OfferRequest req,
            Authentication auth) {
        return offerService.updateOffer(id, req, auth.getName());
    }

    @DeleteMapping("/offers/{id}")
    public void deleteOffer(@PathVariable Long id, Authentication auth) {
        offerService.deleteOffer(id, auth.getName());
    }

    @GetMapping("/feedback")
    public List<RestaurantDtos.FeedbackResponse> getFeedback() {
        return feedbackService.getAllFeedback();
    }

    @GetMapping("/settings")
    public RestaurantDtos.RestaurantSettingsDto getSettings() {
        return settingsService.getSettings();
    }

    @PutMapping("/settings")
    public RestaurantDtos.RestaurantSettingsDto updateSettings(
            @Valid @RequestBody RestaurantDtos.RestaurantSettingsDto req, Authentication auth) {
        return settingsService.updateSettings(req, auth.getName());
    }
}
