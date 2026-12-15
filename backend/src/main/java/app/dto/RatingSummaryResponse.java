package app.dto;

import java.util.Map;

import lombok.Data;

@Data
public class RatingSummaryResponse {
    
	private String eventName;
	private String eventLocation;
	private double averageRating;
	private int totalCustomers;
	private String totalReviews;
	private Map<String, Integer> ratingBreakdown;
}
