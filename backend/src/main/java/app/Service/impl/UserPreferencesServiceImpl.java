
package app.service.impl;

import org.springframework.stereotype.Service;

import app.dao.UserPreferencesDao;
import app.dto.UserPreferencesRequest;
import app.dto.UserPreferencesResponse;
import app.entity.UserPreferences;
import app.service.UserPreferencesService;

@Service
public class UserPreferencesServiceImpl
        implements UserPreferencesService {

    private final UserPreferencesDao preferencesDao;

    public UserPreferencesServiceImpl(
            UserPreferencesDao preferencesDao) {
        this.preferencesDao = preferencesDao;
    }

    @Override
    public UserPreferencesResponse getPreferences(String userId) {

        UserPreferences preferences =
                preferencesDao.getPreferences(userId);

        if (preferences == null) {
            return new UserPreferencesResponse(
                    userId,
                    "English",
                    "Light",
                    "Default preferences retrieved successfully"
            );
        }

        return new UserPreferencesResponse(
                preferences.getUserId(),
                preferences.getLanguage(),
                preferences.getTheme(),
                "Preferences retrieved successfully"
        );
    }

    @Override
    public UserPreferencesResponse updatePreferences(
            String userId,
            UserPreferencesRequest request) {

        preferencesDao.updatePreferences(
                userId,
                request.getLanguage(),
                request.getTheme()
        );

        return new UserPreferencesResponse(
                userId,
                request.getLanguage(),
                request.getTheme(),
                "Preferences updated successfully"
        );
    }
}
