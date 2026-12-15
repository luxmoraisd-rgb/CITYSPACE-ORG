package app.dto;

import java.math.BigDecimal;
import java.util.List;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class EventResponse {

    private String eventId;
    private String eventName;
    private String eventLocation;
    private List<String> eventImages;
    private double rating;
    private BigDecimal eventPrice;
    private String eventDate;
    private String eventDay;
    private String eventTime;
    private String categoryName;

    public EventResponse(
            String eventId,
            String eventName,
            String eventLocation,
            double rating,
            BigDecimal eventPrice,
            List<String> eventImages) {
        this(eventId, eventName, eventLocation, rating, eventPrice, eventImages, null, null, null, null);
    }

    public EventResponse(
            String eventId,
            String eventName,
            String eventLocation,
            double rating,
            BigDecimal eventPrice,
            List<String> eventImages,
            String eventDate,
            String eventDay,
            String eventTime,
            String categoryName) {

        this.eventId = eventId;
        this.eventName = eventName;
        this.eventLocation = eventLocation;
        this.rating = rating;
        this.eventPrice = eventPrice;
        this.eventImages = eventImages;
        this.eventDate = eventDate;
        this.eventDay = eventDay;
        this.eventTime = eventTime;
        this.categoryName = categoryName;
    }
}
