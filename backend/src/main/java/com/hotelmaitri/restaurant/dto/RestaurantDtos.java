package com.hotelmaitri.restaurant.dto;

import com.hotelmaitri.restaurant.domain.enums.DietaryType;
import com.hotelmaitri.restaurant.domain.enums.DiscountType;
import com.hotelmaitri.restaurant.domain.enums.MenuGroup;
import com.hotelmaitri.restaurant.domain.enums.RoleName;
import com.hotelmaitri.restaurant.domain.enums.TableStatus;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class RestaurantDtos {
    private RestaurantDtos() {}

    public record RestaurantSettingsDto(
            Long id,
            @NotBlank String restaurantName,
            String tagline,
            String logoUrl,
            @NotBlank String address,
            @NotBlank String contactNumber,
            String email,
            String openingHours,
            String gstNumber,
            @NotNull @DecimalMin("0.00") @DecimalMax("40.00") BigDecimal gstPercentage,
            @NotBlank String currencySymbol,
            String menuTheme,
            String upiId,
            String upiName
    ) {}

    public record TableCreateRequest(
            @NotNull @Min(1) Integer tableNumber,
            @NotBlank String displayName,
            @NotNull @Min(1) @Max(30) Integer capacity
    ) {}

    public record TableUpdateRequest(
            @NotBlank String displayName,
            @NotNull @Min(1) @Max(30) Integer capacity,
            boolean active
    ) {}

    public record TableResponse(
            Long id,
            Integer tableNumber,
            String displayName,
            Integer capacity,
            String qrToken,
            String qrMenuUrl,
            TableStatus status,
            boolean active,
            Long activeSessionId,
            String activeSessionCode,
            Instant occupiedSince,
            BigDecimal currentBillAmount,
            String currentPaymentStatus,
            int activeOrderCount
    ) {}

    public record CategoryRequest(
            @NotBlank String name,
            String nameMr,
            String description,
            String descriptionMr,
            MenuGroup mainGroup,
            Long parentCategoryId,
            Integer sortOrder,
            boolean active
    ) {}

    public record CategoryResponse(
            Long id,
            String name,
            String nameMr,
            String description,
            String descriptionMr,
            MenuGroup mainGroup,
            Long parentCategoryId,
            String parentCategoryName,
            Integer sortOrder,
            boolean active
    ) {}

    public record MenuItemRequest(
            @NotNull Long categoryId,
            @NotBlank String name,
            String nameMr,
            String description,
            String descriptionMr,
            @NotNull @DecimalMin("1.00") BigDecimal price,
            @DecimalMin("1.00") BigDecimal halfPrice,
            String halfOptionLabel,
            String fullOptionLabel,
            String imageUrl,
            @NotNull DietaryType dietaryType,
            boolean available,
            @Min(1) @Max(180) Integer preparationTimeMins,
            boolean featured
    ) {}

    public record MenuItemResponse(
            Long id,
            Long categoryId,
            String categoryName,
            String categoryNameMr,
            MenuGroup mainGroup,
            Long parentCategoryId,
            String name,
            String nameMr,
            String description,
            String descriptionMr,
            BigDecimal price,
            BigDecimal halfPrice,
            String halfOptionLabel,
            String fullOptionLabel,
            String imageUrl,
            DietaryType dietaryType,
            boolean available,
            Integer preparationTimeMins,
            boolean featured
    ) {}

    public record OfferRequest(
            @NotBlank String title,
            String description,
            String code,
            @NotNull DiscountType discountType,
            @NotNull @DecimalMin("0.01") BigDecimal discountValue,
            @DecimalMin("0.00") BigDecimal minOrderAmount,
            Long applicableItemId,
            @NotNull Instant startDate,
            @NotNull Instant endDate,
            boolean active
    ) {}

    public record OfferResponse(
            Long id,
            String title,
            String description,
            String code,
            DiscountType discountType,
            BigDecimal discountValue,
            BigDecimal minOrderAmount,
            Long applicableItemId,
            String applicableItemName,
            Instant startDate,
            Instant endDate,
            boolean active
    ) {}

    public record FeedbackRequest(
            @NotBlank String qrToken,
            @NotNull @Min(1) @Max(5) Integer foodRating,
            @NotNull @Min(1) @Max(5) Integer serviceRating,
            @NotNull @Min(1) @Max(5) Integer overallRating,
            String comment,
            String customerName
    ) {}

    public record FeedbackResponse(
            Long id,
            Long sessionId,
            Integer tableNumber,
            Integer foodRating,
            Integer serviceRating,
            Integer overallRating,
            String comment,
            String customerName,
            Instant createdAt
    ) {}

    public record StaffCreateRequest(
            @NotBlank String fullName,
            @NotBlank @Size(min = 3, max = 60) String username,
            @Email String email,
            String phone,
            @NotBlank @Size(min = 6) String password,
            @Size(min = 4, max = 8) String pin,
            @NotNull RoleName role,
            boolean active
    ) {}

    public record StaffUpdateRequest(
            @NotBlank String fullName,
            @Email String email,
            String phone,
            String newPassword,
            String newPin,
            @NotNull RoleName role,
            boolean active
    ) {}

    public record StaffResponse(
            Long id,
            String fullName,
            String username,
            String email,
            String phone,
            RoleName role,
            boolean hasPin,
            boolean active,
            Instant createdAt
    ) {}

    public record StaffActivityResponse(
            Long id,
            String username,
            String actionType,
            String entityType,
            String entityId,
            String details,
            Instant createdAt
    ) {}

    public record PublicMenuPayload(
            RestaurantSettingsDto restaurant,
            TableResponse table,
            List<CategoryResponse> categories,
            List<MenuItemResponse> items,
            List<OfferResponse> activeOffers,
            List<OrderDtos.OrderResponse> sessionOrders,
            BillingDtos.BillResponse activeBill
    ) {}
}
