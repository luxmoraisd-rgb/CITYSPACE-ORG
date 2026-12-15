
package app.dto;

import lombok.Data;

@Data
public class OfferResponse {

    private String offerId;
    private String offerTitle;
    private String offerDescription;
    private String validity;
}
