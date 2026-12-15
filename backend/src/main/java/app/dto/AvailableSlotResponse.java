package app.dto;


import lombok.Data;

@Data
public class AvailableSlotResponse {

    private String slotId;

    private String slotStartTime;

    private int availableTables;

    private boolean available;
}