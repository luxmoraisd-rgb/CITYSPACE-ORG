
package app.dao;

import app.entity.UserNotificationSettings;

public interface UserNotificationSettingsDao {

    UserNotificationSettings getNotificationSettings(String userId);

    void saveNotificationSettings(
            String userId,
            boolean bookingUpdates,
            boolean eventReminders);
}
