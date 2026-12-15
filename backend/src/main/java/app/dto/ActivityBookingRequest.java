
package app.dto;

import java.math.BigDecimal;

public class ActivityBookingRequest {

    private String userId;
    private String activityId;
    private String vendorId;
    private String bookingDate;
    private String slotId;
    private String ticketCategoryId;
    private int numberOfGuests;

    private String attendeeName;
    private String attendeeEmail;
    private String attendeePhone;

    private String specialRequests;
    private String promoCode;

    private String paymentMethod;
    private String paymentApp;
    private String upiId;

    private BigDecimal totalAmount;

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getActivityId() { return activityId; }
    public void setActivityId(String activityId) { this.activityId = activityId; }

    public String getVendorId() { return vendorId; }
    public void setVendorId(String vendorId) { this.vendorId = vendorId; }

    public String getBookingDate() { return bookingDate; }
    public void setBookingDate(String bookingDate) { this.bookingDate = bookingDate; }

    public String getSlotId() { return slotId; }
    public void setSlotId(String slotId) { this.slotId = slotId; }

    public String getTicketCategoryId() { return ticketCategoryId; }
    public void setTicketCategoryId(String ticketCategoryId) {
        this.ticketCategoryId = ticketCategoryId;
    }

    public int getNumberOfGuests() { return numberOfGuests; }
    public void setNumberOfGuests(int numberOfGuests) {
        this.numberOfGuests = numberOfGuests;
    }

    public String getAttendeeName() { return attendeeName; }
    public void setAttendeeName(String attendeeName) {
        this.attendeeName = attendeeName;
    }

    public String getAttendeeEmail() { return attendeeEmail; }
    public void setAttendeeEmail(String attendeeEmail) {
        this.attendeeEmail = attendeeEmail;
    }

    public String getAttendeePhone() { return attendeePhone; }
    public void setAttendeePhone(String attendeePhone) {
        this.attendeePhone = attendeePhone;
    }

    public String getSpecialRequests() { return specialRequests; }
    public void setSpecialRequests(String specialRequests) {
        this.specialRequests = specialRequests;
    }

    public String getPromoCode() { return promoCode; }
    public void setPromoCode(String promoCode) {
        this.promoCode = promoCode;
    }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public String getPaymentApp() { return paymentApp; }
    public void setPaymentApp(String paymentApp) {
        this.paymentApp = paymentApp;
    }

    public String getUpiId() { return upiId; }
    public void setUpiId(String upiId) {
        this.upiId = upiId;
    }

    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount;
    }
}
