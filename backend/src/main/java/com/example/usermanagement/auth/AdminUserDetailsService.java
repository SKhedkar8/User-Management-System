package com.example.usermanagement.auth;

import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class AdminUserDetailsService implements UserDetailsService {

    private final AdminUserRepository repository;
    private final RegisteredAccountRepository registeredAccounts;

    public AdminUserDetailsService(
            AdminUserRepository repository,
            RegisteredAccountRepository registeredAccounts) {
        this.repository = repository;
        this.registeredAccounts = registeredAccounts;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        return repository.findByEmailIgnoreCase(email)
                .map(admin -> User.withUsername(admin.getEmail())
                        .password(admin.getPassword())
                        .roles("ADMIN")
                        .build())
                .or(() -> registeredAccounts.findByEmailIgnoreCase(email)
                        .map(account -> User.withUsername(account.getEmail())
                                .password(account.getPassword())
                                .roles("USER")
                                .build()))
                .orElseThrow(() -> new UsernameNotFoundException("Invalid email or password."));
    }
}
