package app.dto;

import java.time.LocalDateTime;

import lombok.Data;

@Data
public class ReviewResponse {

    private String reviewId;
    private String userId;
    private String userName;
    private Double rating;
    private String review;
    private LocalDateTime createdAt;
}