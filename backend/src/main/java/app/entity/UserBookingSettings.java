
package app.entity;

import java.time.LocalDateTime;

public class UserBookingSettings {

    private String id;
    private String activityId;
    private String bookingStatus;
    private String slotId;
    private LocalDateTime createdAt;

    public UserBookingSettings() {
    }

    public UserBookingSettings(
            String id,
            String activityId,
            String bookingStatus,
            String slotId,
            LocalDateTime createdAt) {

        this.id = id;
        this.activityId = activityId;
        this.bookingStatus = bookingStatus;
        this.slotId = slotId;
        this.createdAt = createdAt;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getActivityId() {
        return activityId;
    }

    public void setActivityId(String activityId) {
        this.activityId = activityId;
    }

    public String getBookingStatus() {
        return bookingStatus;
    }

    public void setBookingStatus(String bookingStatus) {
        this.bookingStatus = bookingStatus;
    }

    public String getSlotId() {
        return slotId;
    }

    public void setSlotId(String slotId) {
        this.slotId = slotId;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
