package app.dto;

import java.math.BigDecimal;
import java.util.List;

import lombok.Data;

@Data
public class AboutResponse {

    private BigDecimal priceForTwo;

    private List<String> cuisine;
    
    private List<String>facilities;

    private String description;
}