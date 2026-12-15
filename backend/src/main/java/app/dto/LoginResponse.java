
package app.dto;

public class LoginResponse {

    private String token;
    private String email;
    private String role;
    private Long authId;
    private String message;

    public LoginResponse() {
    }

    public LoginResponse(
            String token,
            String email,
            String role,
            Long authId,
            String message) {

        this.token = token;
        this.email = email;
        this.role = role;
        this.authId = authId;
        this.message = message;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public Long getAuthId() {
        return authId;
    }

    public void setAuthId(Long authId) {
        this.authId = authId;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
