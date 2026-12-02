package com.hotelmaitri.restaurant.service;

import com.hotelmaitri.restaurant.domain.entity.RestaurantSettings;
import com.hotelmaitri.restaurant.dto.RestaurantDtos;
import com.hotelmaitri.restaurant.exception.ResourceNotFoundException;
import com.hotelmaitri.restaurant.repository.RestaurantSettingsRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RestaurantSettingsService {

    private final RestaurantSettingsRepository settingsRepository;
    private final AuditLogService auditLogService;

    public RestaurantSettingsService(RestaurantSettingsRepository settingsRepository, AuditLogService auditLogService) {
        this.settingsRepository = settingsRepository;
        this.auditLogService = auditLogService;
    }

    public RestaurantSettings getEntity() {
        return settingsRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Restaurant settings not initialized"));
    }

    public RestaurantDtos.RestaurantSettingsDto getSettings() {
        return toDto(getEntity());
    }

    @Transactional
    public RestaurantDtos.RestaurantSettingsDto updateSettings(
            RestaurantDtos.RestaurantSettingsDto dto, String actorUsername) {
        RestaurantSettings entity = getEntity();
        entity.setRestaurantName(dto.restaurantName().trim());
        entity.setTagline(dto.tagline());
        entity.setLogoUrl(dto.logoUrl());
        entity.setAddress(dto.address().trim());
        entity.setContactNumber(dto.contactNumber().trim());
        entity.setEmail(dto.email());
        entity.setOpeningHours(dto.openingHours());
        entity.setGstNumber(dto.gstNumber());
        entity.setGstPercentage(dto.gstPercentage());
        entity.setCurrencySymbol(dto.currencySymbol().trim());
        entity.setMenuTheme(dto.menuTheme() != null ? dto.menuTheme() : "SAFFRON_HERITAGE");
        entity.setUpiId(dto.upiId());
        entity.setUpiName(dto.upiName());

        RestaurantSettings saved = settingsRepository.save(entity);
        auditLogService.log(actorUsername, "SETTINGS_UPDATED", "RESTAURANT_SETTINGS",
                String.valueOf(saved.getId()), "Updated branding, GST (" + saved.getGstPercentage() + "%), and contact info");
        return toDto(saved);
    }

    public RestaurantDtos.RestaurantSettingsDto toDto(RestaurantSettings e) {
        return new RestaurantDtos.RestaurantSettingsDto(
                e.getId(),
                e.getRestaurantName(),
                e.getTagline(),
                e.getLogoUrl(),
                e.getAddress(),
                e.getContactNumber(),
                e.getEmail(),
                e.getOpeningHours(),
                e.getGstNumber(),
                e.getGstPercentage(),
                e.getCurrencySymbol(),
                e.getMenuTheme(),
                e.getUpiId(),
                e.getUpiName()
        );
    }
}
