package com.hotelmaitri.restaurant.service;

import com.hotelmaitri.restaurant.domain.entity.MenuCategory;
import com.hotelmaitri.restaurant.domain.entity.MenuItem;
import com.hotelmaitri.restaurant.domain.enums.MenuGroup;
import com.hotelmaitri.restaurant.dto.RestaurantDtos;
import com.hotelmaitri.restaurant.exception.BusinessRuleException;
import com.hotelmaitri.restaurant.exception.ResourceNotFoundException;
import com.hotelmaitri.restaurant.repository.MenuCategoryRepository;
import com.hotelmaitri.restaurant.repository.MenuItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class MenuService {

    private final MenuCategoryRepository categoryRepository;
    private final MenuItemRepository menuItemRepository;
    private final AuditLogService auditLogService;

    public MenuService(
            MenuCategoryRepository categoryRepository,
            MenuItemRepository menuItemRepository,
            AuditLogService auditLogService) {
        this.categoryRepository = categoryRepository;
        this.menuItemRepository = menuItemRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<RestaurantDtos.CategoryResponse> getCategories(boolean activeOnly) {
        List<MenuCategory> list = activeOnly
                ? categoryRepository.findByActiveTrueOrderBySortOrderAscNameAsc()
                : categoryRepository.findAllByOrderBySortOrderAscNameAsc();
        return list.stream().map(this::toCategoryDto).toList();
    }

    @Transactional
    public RestaurantDtos.CategoryResponse createCategory(RestaurantDtos.CategoryRequest req, String actor) {
        if (categoryRepository.existsByNameIgnoreCase(req.name().trim())) {
            throw new BusinessRuleException("Category already exists: " + req.name());
        }
        MenuCategory cat = new MenuCategory();
        applyCategoryFields(cat, req);
        MenuCategory saved = categoryRepository.save(cat);
        auditLogService.log(actor, "CATEGORY_CREATED", "CATEGORY", String.valueOf(saved.getId()), saved.getName());
        return toCategoryDto(saved);
    }

    @Transactional
    public RestaurantDtos.CategoryResponse updateCategory(Long id, RestaurantDtos.CategoryRequest req, String actor) {
        MenuCategory cat = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + id));
        applyCategoryFields(cat, req);
        MenuCategory saved = categoryRepository.save(cat);
        auditLogService.log(actor, "CATEGORY_UPDATED", "CATEGORY", String.valueOf(saved.getId()), saved.getName());
        return toCategoryDto(saved);
    }

    private void applyCategoryFields(MenuCategory cat, RestaurantDtos.CategoryRequest req) {
        cat.setName(req.name().trim());
        cat.setNameMr(req.nameMr() != null && !req.nameMr().isBlank() ? req.nameMr().trim() : null);
        cat.setDescription(req.description());
        cat.setDescriptionMr(req.descriptionMr() != null && !req.descriptionMr().isBlank() ? req.descriptionMr().trim() : null);
        cat.setMainGroup(req.mainGroup() != null ? req.mainGroup() : MenuGroup.VEG);
        if (req.parentCategoryId() != null) {
            if (cat.getId() != null && cat.getId().equals(req.parentCategoryId())) {
                throw new BusinessRuleException("A category cannot be its own parent");
            }
            MenuCategory parent = categoryRepository.findById(req.parentCategoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Parent category not found: " + req.parentCategoryId()));
            cat.setParentCategory(parent);
        } else {
            cat.setParentCategory(null);
        }
        cat.setSortOrder(req.sortOrder() != null ? req.sortOrder() : (cat.getSortOrder() != null ? cat.getSortOrder() : 0));
        cat.setActive(req.active());
    }

    @Transactional
    public void deleteCategory(Long id, String actor) {
        MenuCategory cat = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + id));
        if (!menuItemRepository.findByCategory_IdOrderByNameAsc(id).isEmpty()) {
            throw new BusinessRuleException("Cannot delete category that contains menu items. Move or delete items first.");
        }
        categoryRepository.delete(cat);
        auditLogService.log(actor, "CATEGORY_DELETED", "CATEGORY", String.valueOf(id), cat.getName());
    }

    @Transactional(readOnly = true)
    public List<RestaurantDtos.MenuItemResponse> getMenuItems(boolean publicOnly) {
        List<MenuItem> items = publicOnly
                ? menuItemRepository.findByCategory_ActiveTrueOrderByCategory_SortOrderAscNameAsc()
                : menuItemRepository.findAllByOrderByCategory_SortOrderAscNameAsc();
        return items.stream().map(this::toItemDto).toList();
    }

    @Transactional
    public RestaurantDtos.MenuItemResponse createMenuItem(RestaurantDtos.MenuItemRequest req, String actor) {
        MenuCategory cat = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + req.categoryId()));
        MenuItem item = new MenuItem();
        applyItemFields(item, req, cat);
        MenuItem saved = menuItemRepository.save(item);
        auditLogService.log(actor, "MENU_ITEM_CREATED", "MENU_ITEM", String.valueOf(saved.getId()), saved.getName());
        return toItemDto(saved);
    }

    @Transactional
    public RestaurantDtos.MenuItemResponse updateMenuItem(Long id, RestaurantDtos.MenuItemRequest req, String actor) {
        MenuItem item = menuItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Menu item not found: " + id));
        MenuCategory cat = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + req.categoryId()));
        applyItemFields(item, req, cat);
        MenuItem saved = menuItemRepository.save(item);
        auditLogService.log(actor, "MENU_ITEM_UPDATED", "MENU_ITEM", String.valueOf(saved.getId()), saved.getName());
        return toItemDto(saved);
    }

    @Transactional
    public RestaurantDtos.MenuItemResponse toggleAvailability(Long id, boolean available, String actor) {
        MenuItem item = menuItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Menu item not found: " + id));
        item.setAvailable(available);
        MenuItem saved = menuItemRepository.save(item);
        auditLogService.log(actor, "MENU_ITEM_AVAILABILITY", "MENU_ITEM", String.valueOf(saved.getId()),
                saved.getName() + " -> " + (available ? "Available" : "Out of Stock"));
        return toItemDto(saved);
    }

    @Transactional
    public void deleteMenuItem(Long id, String actor) {
        MenuItem item = menuItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Menu item not found: " + id));
        try {
            menuItemRepository.delete(item);
            menuItemRepository.flush();
            auditLogService.log(actor, "MENU_ITEM_DELETED", "MENU_ITEM", String.valueOf(id), item.getName());
        } catch (Exception ex) {
            // Preserve order history integrity: mark unavailable instead of breaking foreign keys
            item.setAvailable(false);
            menuItemRepository.save(item);
            throw new BusinessRuleException("Item has existing order history and was marked Out of Stock instead of hard-deleted to preserve financial records.");
        }
    }

    private void applyItemFields(MenuItem item, RestaurantDtos.MenuItemRequest req, MenuCategory cat) {
        item.setCategory(cat);
        item.setName(req.name().trim());
        item.setNameMr(req.nameMr() != null && !req.nameMr().isBlank() ? req.nameMr().trim() : null);
        item.setDescription(req.description());
        item.setDescriptionMr(req.descriptionMr() != null && !req.descriptionMr().isBlank() ? req.descriptionMr().trim() : null);
        item.setPrice(req.price());
        item.setHalfPrice(req.halfPrice());
        item.setHalfOptionLabel(req.halfOptionLabel() != null && !req.halfOptionLabel().isBlank() ? req.halfOptionLabel().trim() : null);
        item.setFullOptionLabel(req.fullOptionLabel() != null && !req.fullOptionLabel().isBlank() ? req.fullOptionLabel().trim() : null);
        item.setImageUrl(req.imageUrl());
        item.setDietaryType(req.dietaryType());
        item.setAvailable(req.available());
        item.setPreparationTimeMins(req.preparationTimeMins() != null ? req.preparationTimeMins() : 15);
        item.setFeatured(req.featured());
    }

    public RestaurantDtos.CategoryResponse toCategoryDto(MenuCategory c) {
        return new RestaurantDtos.CategoryResponse(
                c.getId(),
                c.getName(),
                c.getNameMr(),
                c.getDescription(),
                c.getDescriptionMr(),
                c.getMainGroup(),
                c.getParentCategory() != null ? c.getParentCategory().getId() : null,
                c.getParentCategory() != null ? c.getParentCategory().getName() : null,
                c.getSortOrder(),
                c.isActive()
        );
    }

    public RestaurantDtos.MenuItemResponse toItemDto(MenuItem i) {
        MenuCategory cat = i.getCategory();
        return new RestaurantDtos.MenuItemResponse(
                i.getId(),
                cat.getId(),
                cat.getName(),
                cat.getNameMr(),
                cat.getMainGroup(),
                cat.getParentCategory() != null ? cat.getParentCategory().getId() : null,
                i.getName(),
                i.getNameMr(),
                i.getDescription(),
                i.getDescriptionMr(),
                i.getPrice(),
                i.getHalfPrice(),
                i.getHalfOptionLabel(),
                i.getFullOptionLabel(),
                i.getImageUrl(),
                i.getDietaryType(),
                i.isAvailable(),
                i.getPreparationTimeMins(),
                i.isFeatured()
        );
    }
}
