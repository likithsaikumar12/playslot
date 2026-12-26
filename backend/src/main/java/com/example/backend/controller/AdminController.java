package com.example.backend.controller;

import com.example.backend.dto.AdminUserResponse;
import com.example.backend.enums.Role;
import com.example.backend.service.AdminService;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/users")
    public List<AdminUserResponse> getAllUsers() {
        return adminService.getAllUsers();
    }

    @GetMapping("/users/{id}")
    public AdminUserResponse getUserById(
            @PathVariable("id") Long id) {

        return adminService.getUserById(id);
    }

    @GetMapping("/users/role/{role}")
    public List<AdminUserResponse> getUsersByRole(
            @PathVariable("role") Role role) {

        return adminService.getUsersByRole(role);
    }

    @PatchMapping("/users/{id}/block")
    public AdminUserResponse blockUser(
            @PathVariable("id") Long id) {

        return adminService.blockUser(id);
    }

    @PatchMapping("/users/{id}/unblock")
    public AdminUserResponse unblockUser(
            @PathVariable("id") Long id) {

        return adminService.unblockUser(id);
    }

    @GetMapping("/owners/pending")
    public List<AdminUserResponse> getPendingOwners() {

        return adminService.getPendingOwners();
    }

    @PatchMapping("/owners/{id}/approve")
    public AdminUserResponse approveOwner(
            @PathVariable("id") Long id) {

        return adminService.approveOwner(id);
    }

    @PatchMapping("/owners/{id}/revoke")
    public AdminUserResponse revokeOwner(
            @PathVariable("id") Long id) {

        return adminService.revokeOwner(id);
    }
}