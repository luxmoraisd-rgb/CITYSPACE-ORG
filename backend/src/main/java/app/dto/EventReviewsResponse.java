package app.dto;

import java.util.List;

import lombok.Data;

@Data
public class EventReviewsResponse {
	    private String eventId;
	    private String eventName;
	    private Double averageRating;
	    private int totalReviews;
	    private List<ReviewItemResponse> reviews;
}
