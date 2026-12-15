package app.dto;

import java.math.BigDecimal;
import java.util.List;

import lombok.Data;

@Data
public class CategoryItemResponse {
    private String eventId;
    private String eventName;
    private String eventLocation;
    private List<String> eventImages;
    private double rating;
    private BigDecimal eventPrice;
    private String eventTime;
    private String eventDescription;
    private String eventDate;
    private String eventDay;
    private String shortDescription;

    public CategoryItemResponse(
    		String eventId,
            String eventName,
            String eventLocation,
            List<String> eventImages,
            double rating,
            BigDecimal eventPrice,
            String eventTime,
            String eventDescription) {
        this(eventId, eventName, eventLocation, eventImages, rating, eventPrice, eventTime, eventDescription, null, null);
    }

    public CategoryItemResponse(
            String eventId,
            String eventName,
            String eventLocation,
            List<String> eventImages,
            double rating,
            BigDecimal eventPrice,
            String eventTime,
            String eventDescription,
            String eventDate,
            String eventDay) {
        this.eventId=eventId;
        this.eventName = eventName;
        this.eventLocation = eventLocation;
        this.eventImages = eventImages;
        this.rating = rating;
        this.eventPrice = eventPrice;
        this.eventTime = eventTime;
        this.eventDescription = eventDescription;
        this.eventDate = eventDate;
        this.eventDay = eventDay;
    }
}
