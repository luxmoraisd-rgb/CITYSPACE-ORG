package app.dto;

import java.math.BigDecimal;

public class GameResponseDto {

    private String id;
    private String activityId;
    private String name;
    private String description;
    private BigDecimal price;
    private String image;

    public GameResponseDto() {
    }

    public GameResponseDto(String id, String activityId, String name,
                           String description, BigDecimal price, String image) {
        this.id = id;
        this.activityId = activityId;
        this.name = name;
        this.description = description;
        this.price = price;
        this.image = image;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getActivityId() {
        return activityId;
    }

    public void setActivityId(String activityId) {
        this.activityId = activityId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public String getImage() {
        return image;
    }

    public void setImage(String image) {
        this.image = image;
    }
}