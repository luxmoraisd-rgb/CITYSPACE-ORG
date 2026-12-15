
package app.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public class UserPreferencesRequest {

    @NotBlank(message = "Language is required")
    @Pattern(
        regexp = "English|Tamil|Hindi|Telugu|Kannada|Malayalam",
        message = "Choose a supported language"
    )
    private String language;

    @NotBlank(message = "Theme is required")
    @Pattern(
        regexp = "Light|Dark|System Default",
        message = "Choose a supported theme"
    )
    private String theme;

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
