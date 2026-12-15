
package app.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Data;

@Entity
@Data
@Table(name = "event")
public class Event {

    @Id
    @Column(name = "id")
    private String Id;

    private String vendorId;
    private String userId;
    private String eventName;
    private String eventDate;
    private String eventLocation;
    private String eventDescription;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "event_images", columnDefinition = "json")
    private List<String> eventImages;
    private String eventTime;

    private String eventStatus;
    private Long mostVisited;

    private BigDecimal eventPrice;
    private Double latitude;
    private String phoneNo;
    private Double longitude;

    private String categoryId;
    private String categoryName;

    // Subcategory details
    private String subcategoryId;
    private String subcategoryName;

    // Rating
    private Double rating;

    // Artist details
    private String artistName;
    private String artistBio;
    private String artistImage;
    private String artistHighlights;

    // Ticket pricing multipliers
    private Double vipMultiplier;
    private Double premiumMultiplier;

    private Integer durationMinutes;
    private String ageLimit;
    private String organizer;
    private String venueName;
    private String address;
    private String shortDescription;

    private LocalDateTime createdAt;
    private String createdBy;
    private LocalDateTime updatedAt;
    private String updatedBy;

    public String getEventId() {
        return this.Id;
    }

    public void setEventId(String eventId) {
        this.Id = eventId;
    }

    public String getEventImage() {
        return eventImages != null && !eventImages.isEmpty() ? eventImages.get(0) : null;
    }

    public void setEventImage(String eventImage) {
        if (eventImage == null || eventImage.isBlank()) {
            this.eventImages = new ArrayList<>();
        } else {
            this.eventImages = new ArrayList<>(List.of(eventImage));
        }
    }
}


  
