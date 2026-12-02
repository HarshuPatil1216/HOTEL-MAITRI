package com.hotelmaitri.restaurant.controller;

import com.hotelmaitri.restaurant.dto.RestaurantDtos;
import com.hotelmaitri.restaurant.service.CloudinaryService;
import com.hotelmaitri.restaurant.service.MenuService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/manager")
@PreAuthorize("hasRole('MANAGER')")
public class ManagerMenuController {

    private final MenuService menuService;
    private final CloudinaryService cloudinaryService;

    public ManagerMenuController(MenuService menuService, CloudinaryService cloudinaryService) {
        this.menuService = menuService;
        this.cloudinaryService = cloudinaryService;
    }

    @GetMapping("/categories")
    public List<RestaurantDtos.CategoryResponse> getCategories() {
        return menuService.getCategories(false);
    }

    @PostMapping("/categories")
    public RestaurantDtos.CategoryResponse createCategory(
            @Valid @RequestBody RestaurantDtos.CategoryRequest req, Authentication auth) {
        return menuService.createCategory(req, auth.getName());
    }

    @PutMapping("/categories/{id}")
    public RestaurantDtos.CategoryResponse updateCategory(
            @PathVariable Long id, @Valid @RequestBody RestaurantDtos.CategoryRequest req, Authentication auth) {
        return menuService.updateCategory(id, req, auth.getName());
    }

    @DeleteMapping("/categories/{id}")
    public void deleteCategory(@PathVariable Long id, Authentication auth) {
        menuService.deleteCategory(id, auth.getName());
    }

    @GetMapping("/menu-items")
    public List<RestaurantDtos.MenuItemResponse> getMenuItems() {
        return menuService.getMenuItems(false);
    }

    @PostMapping("/menu-items")
    public RestaurantDtos.MenuItemResponse createMenuItem(
            @Valid @RequestBody RestaurantDtos.MenuItemRequest req, Authentication auth) {
        return menuService.createMenuItem(req, auth.getName());
    }

    @PutMapping("/menu-items/{id}")
    public RestaurantDtos.MenuItemResponse updateMenuItem(
            @PathVariable Long id, @Valid @RequestBody RestaurantDtos.MenuItemRequest req, Authentication auth) {
        return menuService.updateMenuItem(id, req, auth.getName());
    }

    @PatchMapping("/menu-items/{id}/availability")
    public RestaurantDtos.MenuItemResponse toggleAvailability(
            @PathVariable Long id, @RequestBody Map<String, Boolean> body, Authentication auth) {
        boolean available = Boolean.TRUE.equals(body.get("available"));
        return menuService.toggleAvailability(id, available, auth.getName());
    }

    @DeleteMapping("/menu-items/{id}")
    public void deleteMenuItem(@PathVariable Long id, Authentication auth) {
        menuService.deleteMenuItem(id, auth.getName());
    }

    @GetMapping("/storage/status")
    public Map<String, Object> storageStatus() {
        return Map.of("cloudinaryConfigured", cloudinaryService.isConfigured());
    }

    @PostMapping("/menu-items/upload-image")
    public Map<String, String> uploadImage(@RequestParam("file") MultipartFile file) {
        String url = cloudinaryService.uploadImage(file);
        return Map.of("imageUrl", url);
    }
}
