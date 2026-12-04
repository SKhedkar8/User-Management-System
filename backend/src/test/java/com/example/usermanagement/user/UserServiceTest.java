package com.example.usermanagement.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.usermanagement.exception.DuplicateEmailException;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository repository;

    @InjectMocks
    private UserService userService;

    @Test
    void createNormalizesEmailAndOptionalFields() {
        when(repository.existsByEmailIgnoreCase("person@example.com")).thenReturn(false);
        when(repository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UserResponse created = userService.create(
                new UserRequest("  Sam Person ", " Person@Example.com ", "  ", " Engineering "));

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(repository).save(captor.capture());
        assertThat(created.fullName()).isEqualTo("Sam Person");
        assertThat(captor.getValue().getEmail()).isEqualTo("person@example.com");
        assertThat(captor.getValue().getPhone()).isNull();
        assertThat(captor.getValue().getDepartment()).isEqualTo("Engineering");
    }

    @Test
    void createRejectsDuplicateEmail() {
        when(repository.existsByEmailIgnoreCase("person@example.com")).thenReturn(true);

        assertThatThrownBy(() -> userService.create(
                new UserRequest("Sam Person", "PERSON@example.com", null, null)))
                .isInstanceOf(DuplicateEmailException.class);

        verify(repository, never()).save(any(User.class));
    }

    @Test
    void updateAllowsTheCurrentUsersEmail() {
        User existing = new User("Sam Person", "person@example.com", null, null);
        when(repository.findById(8L)).thenReturn(Optional.of(existing));
        when(repository.existsByEmailIgnoreCaseAndIdNot("person@example.com", 8L)).thenReturn(false);
        when(repository.save(existing)).thenReturn(existing);

        UserResponse updated = userService.update(
                8L, new UserRequest("Updated Name", "PERSON@example.com", null, null));

        assertThat(updated.fullName()).isEqualTo("Updated Name");
        verify(repository).save(existing);
    }

    @Test
    void deleteMarksTheUserInactiveWithoutRemovingIt() {
        User existing = new User("Sam Person", "person@example.com", null, null);
        when(repository.findById(8L)).thenReturn(Optional.of(existing));
        when(repository.save(existing)).thenReturn(existing);

        userService.delete(8L);

        assertThat(existing.isActive()).isFalse();
        verify(repository).save(existing);
        verify(repository, never()).delete(any(User.class));
    }

    @Test
    void listIncludesInactiveOnlyWhenRequested() {
        when(repository.findAllByActiveTrueOrderByIdDesc())
                .thenReturn(List.of(new User("Active Person", "active@example.com", null, null)));
        when(repository.findAllByOrderByIdDesc())
                .thenReturn(List.of(
                        new User("Active Person", "active@example.com", null, null),
                        inactiveUser()));

        assertThat(userService.findAll(false)).hasSize(1);
        assertThat(userService.findAll(true)).hasSize(2);
        verify(repository).findAllByActiveTrueOrderByIdDesc();
        verify(repository).findAllByOrderByIdDesc();
    }

    private User inactiveUser() {
        User user = new User("Inactive Person", "inactive@example.com", null, null);
        user.deactivate();
        return user;
    }
}
