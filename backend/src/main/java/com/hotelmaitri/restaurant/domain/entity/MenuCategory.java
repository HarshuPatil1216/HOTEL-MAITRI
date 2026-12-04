package com.hotelmaitri.restaurant.domain.entity;

import com.hotelmaitri.restaurant.domain.enums.MenuGroup;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "menu_categories")
public class MenuCategory {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String name;

    @Column(name = "name_mr", length = 120)
    private String nameMr;

    @Column(length = 300)
    private String description;

    @Column(name = "description_mr", length = 350)
    private String descriptionMr;

    @Enumerated(EnumType.STRING)
    @Column(name = "main_group", nullable = false, length = 20)
    private MenuGroup mainGroup = MenuGroup.VEG;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_category_id")
    private MenuCategory parentCategory;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder = 0;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getNameMr() { return nameMr; }
    public void setNameMr(String nameMr) { this.nameMr = nameMr; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getDescriptionMr() { return descriptionMr; }
    public void setDescriptionMr(String descriptionMr) { this.descriptionMr = descriptionMr; }
    public MenuGroup getMainGroup() { return mainGroup; }
    public void setMainGroup(MenuGroup mainGroup) { this.mainGroup = mainGroup; }
    public MenuCategory getParentCategory() { return parentCategory; }
    public void setParentCategory(MenuCategory parentCategory) { this.parentCategory = parentCategory; }
    public Integer getSortOrder() { return sortOrder; }
    public void setSortOrder(Integer sortOrder) { this.sortOrder = sortOrder; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
