package com.example.usermanagement.user;

import com.example.usermanagement.exception.DuplicateEmailException;
import com.example.usermanagement.exception.UserNotFoundException;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository repository;

    public UserService(UserRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> findAll(boolean includeInactive) {
        List<User> users = includeInactive
                ? repository.findAllByOrderByIdDesc()
                : repository.findAllByActiveTrueOrderByIdDesc();
        return users.stream().map(UserResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public UserResponse findById(Long id) {
        return UserResponse.from(getActiveUser(id));
    }

    @Transactional
    public UserResponse create(UserRequest request) {
        String email = normalizeEmail(request.email());
        if (repository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateEmailException(email);
        }
        User user = new User(
                request.fullName().trim(),
                email,
                normalizeOptional(request.phone()),
                normalizeOptional(request.department()));
        return UserResponse.from(repository.save(user));
    }

    @Transactional
    public UserResponse update(Long id, UserRequest request) {
        User user = getActiveUser(id);
        String email = normalizeEmail(request.email());
        if (repository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new DuplicateEmailException(email);
        }
        user.update(
                request.fullName().trim(),
                email,
                normalizeOptional(request.phone()),
                normalizeOptional(request.department()));
        return UserResponse.from(repository.save(user));
    }

    @Transactional
    public void delete(Long id) {
        User user = getActiveUser(id);
        user.deactivate();
        repository.save(user);
    }

    private User getActiveUser(Long id) {
        return repository.findById(id)
                .filter(User::isActive)
                .orElseThrow(() -> new UserNotFoundException(id));
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizeOptional(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
