package app.dto;

import java.time.LocalDateTime;

import lombok.Data;

@Data
public class ReviewItemResponse {
	    private String reviewId;
	    private String Id;
	    private String eventName;
	    private String userId;
	    private Double rating;
	    private String reviewComment;
	    private LocalDateTime createdAt;
}
