
package app.entity;

public class UserNotificationSettings {

    private String userId;
    private boolean bookingUpdates;
    private boolean eventReminders;

    public UserNotificationSettings() {
    }

    public UserNotificationSettings(String userId,
                                    boolean bookingUpdates,
                                    boolean eventReminders) {
        this.userId = userId;
        this.bookingUpdates = bookingUpdates;
        this.eventReminders = eventReminders;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public boolean isBookingUpdates() {
        return bookingUpdates;
    }

    public void setBookingUpdates(boolean bookingUpdates) {
        this.bookingUpdates = bookingUpdates;
    }

    public boolean isEventReminders() {
        return eventReminders;
    }

    public void setEventReminders(boolean eventReminders) {
        this.eventReminders = eventReminders;
    }
}
