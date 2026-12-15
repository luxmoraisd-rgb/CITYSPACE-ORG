
package app.entity;

public class UserPreferences {

    private String userId;
    private String language;
    private String theme;

    public UserPreferences() {
    }

    public UserPreferences(String userId, String language, String theme) {
        this.userId = userId;
        this.language = language;
        this.theme = theme;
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
}
