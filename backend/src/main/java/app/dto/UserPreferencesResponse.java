
package app.dto;

public class UserPreferencesResponse {

    private String userId;
    private String language;
    private String theme;
    private String message;

    public UserPreferencesResponse() {
    }

    public UserPreferencesResponse(
            String userId,
            String language,
            String theme,
            String message) {

        this.userId = userId;
        this.language = language;
        this.theme = theme;
        this.message = message;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }

    public String getTheme() {
        return theme;
    }

    public void setTheme(String theme) {
        this.theme = theme;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
