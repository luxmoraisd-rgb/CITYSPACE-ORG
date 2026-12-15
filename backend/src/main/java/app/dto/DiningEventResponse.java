package app.dto;

import java.math.BigDecimal;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonPropertyOrder;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@JsonPropertyOrder({
    "eventName",
    "eventLocation",
    "latitude",
    "longitude",
    "rating",
    "eventPrice",
    "eventDescription",
    "eventTime",
    "eventImages",
    "offers",
    "menuImages",
    "reviews",
    "about",
    "seatingAreas",
    "location"
})
public class DiningEventResponse {
	

    private String eventName;

    private String eventLocation;

    private Double latitude;

    private Double longitude;

    private double rating;

    private BigDecimal eventPrice;

    private String eventDescription;

    private String eventTime;

    private List<String> eventImages;

    private List<String> menuImages;

    private List<OfferResponse> offers;

    private List<ReviewResponse> reviews;

    private AboutResponse about;

    private List<String> seatingAreas;

    private LocationResponse location;
}

