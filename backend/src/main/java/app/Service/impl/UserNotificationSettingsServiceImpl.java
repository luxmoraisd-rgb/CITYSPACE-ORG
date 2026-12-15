
package app.service.impl;

import org.springframework.stereotype.Service;

import app.dao.UserNotificationSettingsDao;
import app.dto.UserNotificationSettingsRequest;
import app.dto.UserNotificationSettingsResponse;
import app.entity.UserNotificationSettings;
import app.service.UserNotificationSettingsService;

@Service
public class UserNotificationSettingsServiceImpl
        implements UserNotificationSettingsService {

    private final UserNotificationSettingsDao notificationDao;

    public UserNotificationSettingsServiceImpl(
            UserNotificationSettingsDao notificationDao) {
        this.notificationDao = notificationDao;
    }

    @Override
    public UserNotificationSettingsResponse getNotificationSettings(
            String userId) {

        UserNotificationSettings settings =
                notificationDao.getNotificationSettings(userId);

        if (settings == null) {
            throw new RuntimeException(
                    "Notification settings not found for user: " + userId);
        }

        return new UserNotificationSettingsResponse(
                settings.getUserId(),
                settings.isBookingUpdates(),
                settings.isEventReminders(),
                "Notification settings retrieved successfully"
        );
    }

    @Override
    public UserNotificationSettingsResponse updateNotificationSettings(
            String userId,
            UserNotificationSettingsRequest request) {

        notificationDao.saveNotificationSettings(
                userId,
                request.getBookingUpdates(),
                request.getEventReminders()
        );

        return new UserNotificationSettingsResponse(
                userId,
                request.getBookingUpdates(),
                request.getEventReminders(),
                "Notification settings updated successfully"
        );
    }
}
