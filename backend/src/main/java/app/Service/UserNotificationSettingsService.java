
package app.service;

import app.dto.UserNotificationSettingsRequest;
import app.dto.UserNotificationSettingsResponse;

public interface UserNotificationSettingsService {

    UserNotificationSettingsResponse getNotificationSettings(
            String userId);

    UserNotificationSettingsResponse updateNotificationSettings(
            String userId,
            UserNotificationSettingsRequest request);
}
