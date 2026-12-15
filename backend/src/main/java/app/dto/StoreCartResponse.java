package app.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class StoreCartResponse {

    private String cartId;
    private String productId;
    private Integer quantity;
    private String name;
    private BigDecimal price;
    private String productImage;
    private Integer availableQuantity;
}
