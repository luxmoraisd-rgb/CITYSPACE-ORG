package app.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Entity
@Data
@Table(name = "review")
public class Review {

    @Id
    @Column(name = "review_id")
    private String reviewId;

    private String Id;

    private String userId;
    
    private String userName;
    
    private String categoryName;

    @NotNull(message="Please give some rating")
    private Double rating;
    
    @NotBlank(message="Please give some comments")
    private String reviewComment;
    
    private String status;
    
    private String replyComment;

    private LocalDateTime createdAt;

    private String createdBy;
    
    

   
}
