package com.example.usermanagement.auth;

import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class RegistrationService {

    private final RegisteredAccountRepository registeredAccounts;
    private final AdminUserRepository adminUsers;
    private final PasswordEncoder passwordEncoder;

    public RegistrationService(
            RegisteredAccountRepository registeredAccounts,
            AdminUserRepository adminUsers,
            PasswordEncoder passwordEncoder) {
        this.registeredAccounts = registeredAccounts;
        this.adminUsers = adminUsers;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public RegisteredAccount register(String email, String password) {
        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        if (adminUsers.existsByEmailIgnoreCase(normalizedEmail)
                || registeredAccounts.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }

        return registeredAccounts.save(
                new RegisteredAccount(normalizedEmail, passwordEncoder.encode(password)));
    }
}
