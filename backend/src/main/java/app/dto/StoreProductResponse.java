package app.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class StoreProductResponse {

    private String productId;
    private String vendorId;
    private String subcategoryId;
    private String brand;
    private String stockStatus;
    private BigDecimal originalPrice;
    private BigDecimal discountPercentage;
    private BigDecimal rating;

    private String productName;
    private String productDescription;
    private BigDecimal productPrice;
    private Integer availableQuantity;
    private String productImage;
}
