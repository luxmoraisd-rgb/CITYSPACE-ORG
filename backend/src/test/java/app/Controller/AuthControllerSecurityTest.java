package app.Controller;

import static org.mockito.ArgumentMatchers.any;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;
import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.MediaType;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.CannotGetJdbcConnectionException;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.CannotCreateTransactionException;

import app.Service.AuthService;
import app.entity.Auth;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AuthControllerSecurityTest {

    @Autowired
    private TestRestTemplate restTemplate;

    @LocalServerPort
    private int port;

    @MockitoBean
    private AuthService authService;

    @Test
    void passwordResetAcceptsPasswordsFromEightThroughTwentyTwoCharacters()
            throws Exception {
        when(authService.resetPassword(any(), any(), any())).thenReturn(true);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        for (int length : new int[] { 8, 22 }) {
            String password = "a".repeat(length);
            HttpEntity<String> request = new HttpEntity<>(
                    "{\"email\":\"user@example.com\",\"otp\":\"123456\","
                            + "\"newPassword\":\"" + password + "\"}",
                    headers
            );

            ResponseEntity<String> response = restTemplate.postForEntity(
                    "http://localhost:" + port + "/api/auth/reset-password",
                    request,
                    String.class
            );

            assertEquals(200, response.getStatusCode().value());
        }
    }

    @Test
    void passwordResetRejectsPasswordsOutsideTheEightToTwentyTwoCharacterRange()
            throws Exception {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        for (int length : new int[] { 7, 23 }) {
            String password = "a".repeat(length);
            HttpEntity<String> request = new HttpEntity<>(
                    "{\"email\":\"user@example.com\",\"otp\":\"123456\","
                            + "\"newPassword\":\"" + password + "\"}",
                    headers
            );

            ResponseEntity<String> response = restTemplate.postForEntity(
                    "http://localhost:" + port + "/api/auth/reset-password",
                    request,
                    String.class
            );

            assertEquals(400, response.getStatusCode().value());
        }
    }

    @Test
    void registrationEndpointIsPublic() throws Exception {
        when(authService.register(any(Auth.class)))
                .thenReturn("Email is required");

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setOrigin("http://localhost:5173");
        HttpEntity<String> request = new HttpEntity<>(
                "{\"email\":\"\",\"password\":\"\"}",
                headers
        );

        ResponseEntity<String> response = restTemplate.postForEntity(
                "http://localhost:" + port + "/api/auth/register",
                request,
                String.class
        );

        assertEquals(200, response.getStatusCode().value());
        assertEquals("Email is required", response.getBody());
        assertEquals(
                "http://localhost:5173",
                response.getHeaders().getFirst("Access-Control-Allow-Origin")
        );
    }

    @Test
    void loginEndpointIsPublic() throws Exception {
        when(authService.login("", "", false))
                .thenReturn("Email not found");

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setOrigin("http://localhost:5173");
        HttpEntity<String> request = new HttpEntity<>(
                "{\"email\":\"\",\"password\":\"\"}",
                headers
        );

        ResponseEntity<String> response = restTemplate.postForEntity(
                "http://localhost:" + port + "/api/auth/login",
                request,
                String.class
        );

        assertEquals(200, response.getStatusCode().value());
        assertEquals("Email not found", response.getBody());
    }

    @Test
    void registrationReportsDatabaseFailureInsteadOfSecurityForbidden()
            throws Exception {
        when(authService.register(any(Auth.class)))
                .thenThrow(new CannotCreateTransactionException("Database unavailable"));

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setOrigin("http://localhost:5173");
        HttpEntity<String> request = new HttpEntity<>(
                "{\"email\":\"user@example.com\",\"password\":\"password\"}",
                headers
        );

        ResponseEntity<String> response = restTemplate.postForEntity(
                "http://localhost:" + port + "/api/auth/register",
                request,
                String.class
        );

        assertEquals(503, response.getStatusCode().value());
        assertEquals(
                "http://localhost:5173",
                response.getHeaders().getFirst("Access-Control-Allow-Origin")
        );
        assertTrue(response.getBody().contains("database is unavailable"));
    }

    @Test
    void registrationReportsJdbcConnectionFailureAsServiceUnavailable()
            throws Exception {
        when(authService.register(any(Auth.class)))
                .thenThrow(new CannotGetJdbcConnectionException(
                        "Database connection failed"));

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<String> request = new HttpEntity<>(
                "{\"email\":\"user@example.com\",\"password\":\"password\"}",
                headers
        );

        ResponseEntity<String> response = restTemplate.postForEntity(
                "http://localhost:" + port + "/api/auth/register",
                request,
                String.class
        );

        assertEquals(503, response.getStatusCode().value());
        assertTrue(response.getBody().contains("DB_PASSWORD"));
    }
}
