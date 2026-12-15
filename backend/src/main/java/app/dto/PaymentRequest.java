
package app.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class PaymentRequest {

    private String bookingId;
    private String userId;
    private BigDecimal amount;

    private String checkoutType;
    private String productId;
    private Integer quantity;
    private String paymentMethod;

    private String recipientName;
    private String phoneNumber;
    private String address;
    private String city;
    private String state;
    private String pincode;

}