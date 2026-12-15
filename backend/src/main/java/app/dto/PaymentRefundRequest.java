
package app.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class PaymentRefundRequest {

    private String paymentId;

    private BigDecimal amount;

    private String reason;
}
