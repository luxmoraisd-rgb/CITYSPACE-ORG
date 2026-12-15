
package app.mapper;

import app.dto.ActivityBookingRequest;
import app.dto.ActivityBookingResponse;
import app.entity.Booking;

public class ActivityBookingMapper {

    private ActivityBookingMapper() {
    }

    public static Booking toEntity(ActivityBookingRequest request) {

        Booking booking = new Booking();

        booking.setUserId(request.getUserId());
        booking.setId(request.getActivityId());
        booking.setVendorId(request.getVendorId());
        booking.setBookingDate(request.getBookingDate());
        booking.setSlotId(request.getSlotId());
        booking.setTicketCategoryId(request.getTicketCategoryId());
        booking.setNumberOfGuests(request.getNumberOfGuests());

        booking.setAttendeeName(request.getAttendeeName());
        booking.setAttendeeEmail(request.getAttendeeEmail());
        booking.setAttendeePhone(request.getAttendeePhone());

        booking.setSpecialRequests(request.getSpecialRequests());
        booking.setPromoCode(request.getPromoCode());

        booking.setPaymentMethod(request.getPaymentMethod());
        booking.setPaymentApp(request.getPaymentApp());
        booking.setUpiId(request.getUpiId());

        booking.setTotalAmount(request.getTotalAmount());

        return booking;
    }

    public static ActivityBookingResponse toResponse(Booking booking) {

        ActivityBookingResponse response = new ActivityBookingResponse();

        response.setBookingId(booking.getBookingId());
        response.setUserId(booking.getUserId());
        response.setActivityId(booking.getId());
        response.setVendorId(booking.getVendorId());
        response.setBookingDate(booking.getBookingDate());
        response.setSlotId(booking.getSlotId());
        response.setTicketCategoryId(booking.getTicketCategoryId());
        response.setNumberOfGuests(booking.getNumberOfGuests());
        response.setBookingStatus(booking.getBookingStatus());
        response.setTotalAmount(booking.getTotalAmount());

        response.setAttendeeName(booking.getAttendeeName());
        response.setAttendeeEmail(booking.getAttendeeEmail());
        response.setAttendeePhone(booking.getAttendeePhone());

        response.setSpecialRequests(booking.getSpecialRequests());
        response.setPromoCode(booking.getPromoCode());

        response.setPaymentMethod(booking.getPaymentMethod());
        response.setPaymentApp(booking.getPaymentApp());
        response.setUpiId(booking.getUpiId());

        response.setCreatedAt(booking.getCreatedAt());

        return response;
    }
}
