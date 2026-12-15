
package app.dao;

import app.entity.UserPreferences;

public interface UserPreferencesDao {

    UserPreferences getPreferences(String userId);

    void updatePreferences(
            String userId,
            String language,
            String theme);
}
