package app.service;

import app.dto.UserSettingsRequest;
import app.dto.UserSettingsResponse;

public interface UserSettingsService {

    UserSettingsResponse getProfile(String userId);

    UserSettingsResponse updateProfile(
            String userId,
            UserSettingsRequest request
    );
}