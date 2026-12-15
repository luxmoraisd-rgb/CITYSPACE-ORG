package app.dto;

import lombok.Data;

@Data
public class SeatingZoneResponse {
	    private String zoneName;

	    private int availableTables;

	    private boolean available;
}
