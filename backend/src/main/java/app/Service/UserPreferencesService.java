
package app.service;

import app.dto.UserPreferencesRequest;
import app.dto.UserPreferencesResponse;

public interface UserPreferencesService {

    UserPreferencesResponse getPreferences(String userId);

    UserPreferencesResponse updatePreferences(
            String userId,
            UserPreferencesRequest request);
}
