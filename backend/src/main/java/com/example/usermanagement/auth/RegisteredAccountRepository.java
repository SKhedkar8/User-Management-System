package com.example.usermanagement.auth;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RegisteredAccountRepository extends JpaRepository<RegisteredAccount, Long> {
    Optional<RegisteredAccount> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
}
