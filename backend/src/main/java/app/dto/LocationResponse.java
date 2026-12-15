package app.dto;

import lombok.Data;

@Data
public class LocationResponse {

    private String address;
    private Double latitude;
    private Double longitude;
    private String phoneNo;

}