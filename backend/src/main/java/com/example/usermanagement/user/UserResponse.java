package com.example.usermanagement.user;

public record UserResponse(Long id, String fullName, String email, String phone, String department, boolean active) {

    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getDepartment(),
                user.isActive());
    }
}
