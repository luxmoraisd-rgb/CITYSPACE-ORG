package app.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ReviewRequest {

    @JsonProperty("id")
    @JsonAlias({"Id", "id", "storeId", "eventId", "venueId", "targetId"})
    private String Id;

    @JsonProperty("userId")
    @JsonAlias({"userId", "user_id"})
    private String userId;

    @JsonProperty("userName")
    @JsonAlias({"userName", "user_name", "name"})
    private String userName;

    @JsonProperty("categoryName")
    @JsonAlias({"categoryName", "category_name", "category"})
    private String categoryName;

    @NotNull(message = "Please give some rating")
    private Double rating;

    @JsonProperty("reviewComment")
    @JsonAlias({"reviewComment", "review_comment", "comment", "review"})
    private String reviewComment;
}
