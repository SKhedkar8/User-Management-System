package com.example.usermanagement.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UserRequest(
        @NotBlank(message = "Full name is required.")
        @Size(min = 2, max = 100, message = "Full name must be between 2 and 100 characters.")
        String fullName,

        @NotBlank(message = "Email is required.")
        @Email(message = "Enter a valid email address.")
        @Size(max = 254, message = "Email cannot exceed 254 characters.")
        String email,

        @Pattern(regexp = "^$|^[0-9+() .-]{7,30}$", message = "Enter a valid phone number.")
        String phone,

        @Size(max = 100, message = "Department cannot exceed 100 characters.")
        String department) {
}
