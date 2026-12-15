
package app.dto;

public class UserNotificationSettingsResponse {

    private String userId;
    private boolean bookingUpdates;
    private boolean eventReminders;
    private String message;

    public UserNotificationSettingsResponse() {
    }

    public UserNotificationSettingsResponse(
            String userId,
            boolean bookingUpdates,
            boolean eventReminders,
            String message) {

        this.userId = userId;
        this.bookingUpdates = bookingUpdates;
        this.eventReminders = eventReminders;
        this.message = message;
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

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
