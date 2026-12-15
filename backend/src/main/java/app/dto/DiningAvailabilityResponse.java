package app.dto;

import java.util.List;
import app.entity.AvailableTable;
import lombok.Data;

@Data
public class DiningAvailabilityResponse {

    private String eventId;

    private String bookingDate;

    private int numberOfGuests;

    private int maxGuests;

    private List<String> seatingAreas;

    private List<SeatingZoneResponse> seatingZones;

    private List<AvailableTable> tables;

    private List<AvailableSlotResponse> timeSlots;
}