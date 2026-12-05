package com.hotelmaitri.restaurant.domain.entity;

import com.hotelmaitri.restaurant.domain.enums.DietaryType;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "menu_items")
public class MenuItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private MenuCategory category;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(name = "name_mr", length = 160)
    private String nameMr;

    @Column(length = 600)
    private String description;

    @Column(name = "description_mr", length = 600)
    private String descriptionMr;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Column(name = "half_price", precision = 12, scale = 2)
    private BigDecimal halfPrice;

    @Column(name = "half_option_label", length = 60)
    private String halfOptionLabel;

    @Column(name = "full_option_label", length = 60)
    private String fullOptionLabel;

    @Column(name = "image_url", length = 600)
    private String imageUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "dietary_type", nullable = false, length = 20)
    private DietaryType dietaryType = DietaryType.VEG;

    @Column(nullable = false)
    private boolean available = true;

    @Column(name = "preparation_time_mins", nullable = false)
    private Integer preparationTimeMins = 15;

    @Column(nullable = false)
    private boolean featured = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public MenuCategory getCategory() { return category; }
    public void setCategory(MenuCategory category) { this.category = category; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getNameMr() { return nameMr; }
    public void setNameMr(String nameMr) { this.nameMr = nameMr; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getDescriptionMr() { return descriptionMr; }
    public void setDescriptionMr(String descriptionMr) { this.descriptionMr = descriptionMr; }
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public BigDecimal getHalfPrice() { return halfPrice; }
    public void setHalfPrice(BigDecimal halfPrice) { this.halfPrice = halfPrice; }
    public String getHalfOptionLabel() { return halfOptionLabel; }
    public void setHalfOptionLabel(String halfOptionLabel) { this.halfOptionLabel = halfOptionLabel; }
    public String getFullOptionLabel() { return fullOptionLabel; }
    public void setFullOptionLabel(String fullOptionLabel) { this.fullOptionLabel = fullOptionLabel; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public DietaryType getDietaryType() { return dietaryType; }
    public void setDietaryType(DietaryType dietaryType) { this.dietaryType = dietaryType; }
    public boolean isAvailable() { return available; }
    public void setAvailable(boolean available) { this.available = available; }
    public Integer getPreparationTimeMins() { return preparationTimeMins; }
    public void setPreparationTimeMins(Integer preparationTimeMins) { this.preparationTimeMins = preparationTimeMins; }
    public boolean isFeatured() { return featured; }
    public void setFeatured(boolean featured) { this.featured = featured; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
