package app.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Data;

@Entity
@Data
@Table(name = "restaurantdetails")
public class RestaurantDetails {

    @Id
    private String detailsId;

    private String id;

    private BigDecimal priceForTwo;

    private List<String> cuisine;

    private List<String> facilities;

    @Column(columnDefinition = "JSON")
    private List<String> menuImages;

    private String description;

    private LocalDateTime createdAt;

    private String createdBy;

    private LocalDateTime updatedAt;

    private String updatedBy;
}