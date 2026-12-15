
package app.dto;

import jakarta.validation.constraints.NotNull;

public class UserNotificationSettingsRequest {

    @NotNull(message = "Booking updates preference is required")
    private Boolean bookingUpdates;

    @NotNull(message = "Event reminders preference is required")
    private Boolean eventReminders;

    public Boolean getBookingUpdates() {
        return bookingUpdates;
    }

    public void setBookingUpdates(Boolean bookingUpdates) {
        this.bookingUpdates = bookingUpdates;
    }

    public Boolean getEventReminders() {
        return eventReminders;
    }

    public void setEventReminders(Boolean eventReminders) {
        this.eventReminders = eventReminders;
    }
}
