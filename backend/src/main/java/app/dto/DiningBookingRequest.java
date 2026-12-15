package app.dto;

import lombok.Data;

@Data
public class DiningBookingRequest {

	private String userId;
	private String id;
	private int numberOfGuests;
	private String bookingDate;
	private String slotId;
	private String zoneName;
	private String tableId;
	private String attendeeName;
	private String attendeeEmail;
	private String attendeePhone;
}
