package com.example.usermanagement.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class RegistrationServiceTest {

    @Mock
    private RegisteredAccountRepository registeredAccounts;

    @Mock
    private AdminUserRepository adminUsers;

    private RegistrationService registrationService;

    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @BeforeEach
    void setUp() {
        registrationService = new RegistrationService(registeredAccounts, adminUsers, passwordEncoder);
    }

    @Test
    void registerNormalizesEmailAndStoresAnEncodedPassword() {
        when(adminUsers.existsByEmailIgnoreCase("person@example.com")).thenReturn(false);
        when(registeredAccounts.existsByEmailIgnoreCase("person@example.com")).thenReturn(false);
        when(registeredAccounts.save(any(RegisteredAccount.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        RegisteredAccount account = registrationService.register(" Person@Example.com ", "correct-horse");

        assertThat(account.getEmail()).isEqualTo("person@example.com");
        assertThat(account.getPassword()).isNotEqualTo("correct-horse");
        assertThat(passwordEncoder.matches("correct-horse", account.getPassword())).isTrue();
    }

    @Test
    void registerRejectsAnExistingAdministratorEmail() {
        when(adminUsers.existsByEmailIgnoreCase("admin@example.com")).thenReturn(true);

        assertThatThrownBy(() -> registrationService.register("admin@example.com", "correct-horse"))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("already exists");

        verify(registeredAccounts, never()).save(any(RegisteredAccount.class));
    }
}
