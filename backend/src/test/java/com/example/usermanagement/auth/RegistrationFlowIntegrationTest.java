package com.example.usermanagement.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:registration-flow;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "app.admin.email=integration-admin@example.com",
        "app.admin.password=integration-test-password"
})
@AutoConfigureMockMvc
class RegistrationFlowIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void registersSignsInAndCompletesUserCrud() throws Exception {
        String email = "integration-" + UUID.randomUUID() + "@example.com";
        CsrfDetails csrf = getCsrfDetails();
        String registrationBody = objectMapper.writeValueAsString(
                new AuthController.RegistrationRequest(email, "secure-test-password"));

        MvcResult registration = mockMvc.perform(post("/api/auth/register")
                        .cookie(csrf.cookie())
                        .header(csrf.headerName(), csrf.token())
                        .contentType("application/json")
                        .content(registrationBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andReturn();

        MockHttpSession session = (MockHttpSession) registration.getRequest().getSession(false);
        org.assertj.core.api.Assertions.assertThat(session).isNotNull();

        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));

        mockMvc.perform(post("/api/auth/logout")
                        .session(session)
                        .cookie(csrf.cookie())
                        .header(csrf.headerName(), csrf.token()))
                .andExpect(status().isNoContent());

        CsrfDetails loginCsrf = getCsrfDetails();
        String loginBody = objectMapper.writeValueAsString(
                new AuthController.LoginRequest(email, "secure-test-password"));
        MvcResult login = mockMvc.perform(post("/api/auth/login")
                        .cookie(loginCsrf.cookie())
                        .header(loginCsrf.headerName(), loginCsrf.token())
                        .contentType("application/json")
                        .content(loginBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andReturn();
        session = (MockHttpSession) login.getRequest().getSession(false);
        org.assertj.core.api.Assertions.assertThat(session).isNotNull();

        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));

        String createBody = """
                {"fullName":"Taylor Example","email":"taylor@example.com","phone":"+1 555 010 1234","department":"Engineering"}
                """;
        MvcResult created = mockMvc.perform(post("/api/users")
                        .session(session)
                        .cookie(loginCsrf.cookie())
                        .header(loginCsrf.headerName(), loginCsrf.token())
                        .contentType("application/json")
                        .content(createBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fullName").value("Taylor Example"))
                .andReturn();
        JsonNode user = objectMapper.readTree(created.getResponse().getContentAsString());
        long userId = user.get("id").asLong();

        String updateBody = """
                {"fullName":"Taylor Updated","email":"taylor@example.com","phone":"","department":"People"}
                """;
        mockMvc.perform(put("/api/users/{id}", userId)
                        .session(session)
                        .cookie(loginCsrf.cookie())
                        .header(loginCsrf.headerName(), loginCsrf.token())
                        .contentType("application/json")
                        .content(updateBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Taylor Updated"))
                .andExpect(jsonPath("$.department").value("People"));

        mockMvc.perform(get("/api/users").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].email").value("taylor@example.com"))
                .andExpect(jsonPath("$[0].active").value(true));

        mockMvc.perform(delete("/api/users/{id}", userId)
                        .session(session)
                        .cookie(loginCsrf.cookie())
                        .header(loginCsrf.headerName(), loginCsrf.token()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/users/{id}", userId).session(session))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/users").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());

        mockMvc.perform(get("/api/users?includeInactive=true").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(userId))
                .andExpect(jsonPath("$[0].email").value("taylor@example.com"))
                .andExpect(jsonPath("$[0].active").value(false));
    }

    @Test
    void rejectsRegistrationWithAnInvalidPasswordLength() throws Exception {
        CsrfDetails csrf = getCsrfDetails();
        String registrationBody = objectMapper.writeValueAsString(
                new AuthController.RegistrationRequest("short-password@example.com", "short"));

        mockMvc.perform(post("/api/auth/register")
                        .cookie(csrf.cookie())
                        .header(csrf.headerName(), csrf.token())
                        .contentType("application/json")
                        .content(registrationBody))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.password")
                        .value("Password must be between 8 and 72 characters."));
    }

    private CsrfDetails getCsrfDetails() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode csrf = objectMapper.readTree(result.getResponse().getContentAsString());
        Cookie cookie = result.getResponse().getCookie("XSRF-TOKEN");
        org.assertj.core.api.Assertions.assertThat(cookie).isNotNull();
        return new CsrfDetails(csrf.get("token").asText(), csrf.get("headerName").asText(), cookie);
    }

    private record CsrfDetails(String token, String headerName, Cookie cookie) {
    }
}
