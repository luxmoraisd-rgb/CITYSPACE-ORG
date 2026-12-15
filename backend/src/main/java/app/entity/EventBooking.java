package app.entity;

import java.math.BigDecimal;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonAlias;

public class EventBooking {
    private String bookingId;
    private String userId;
    private String vendorId;
    @JsonAlias({"id"})
    private String eventId;
    private String bookingDate;
    @JsonAlias({"bookingTime"})
    private String slotId;
    private String slotTime;
    private String ticketCategoryId;
    private String ticketTier;
    @JsonAlias({"numberOfGuests", "tickets", "quantity"})
    private Integer numberOfTickets;
    @JsonAlias({"totalAmount"})
    private BigDecimal amount;
    @JsonAlias({"bookingStatus"})
    private String status;
    private String attendeeName;
    private String attendeeEmail;
    private String attendeePhone;
    private String specialRequests;
    private String promoCode;
    private String paymentMethod;
    private String paymentApp;
    private String upiId;
    private String paymentStatus;
    private String razorpayOrderId;
    private String razorpayPaymentId;
    private String eventName;
    private String categoryName;
    private String eventLocation;
    private String eventImages;
    private String createdAt;

    public String getBookingId() { return bookingId; }
    public void setBookingId(String bookingId) { this.bookingId = bookingId; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getVendorId() { return vendorId; }
    public void setVendorId(String vendorId) { this.vendorId = vendorId; }
    public String getEventId() { return eventId; }
    public void setEventId(String eventId) { this.eventId = eventId; }
    public String getId() { return eventId; }
    public void setId(String id) {
        if ((this.eventId == null || this.eventId.isBlank()) && id != null) {
            this.eventId = id;
        }
    }
    public String getBookingDate() { return bookingDate; }
    public void setBookingDate(String bookingDate) { this.bookingDate = bookingDate; }
    public String getSlotId() { return slotId; }
    public void setSlotId(String slotId) { this.slotId = slotId; }
    public String getSlotTime() { return slotTime; }
    public void setSlotTime(String slotTime) { this.slotTime = slotTime; }
    public String getTicketCategoryId() { return ticketCategoryId; }
    public void setTicketCategoryId(String ticketCategoryId) { this.ticketCategoryId = ticketCategoryId; }
    public String getTicketTier() { return ticketTier; }
    public void setTicketTier(String ticketTier) { this.ticketTier = ticketTier; }
    public Integer getNumberOfTickets() { return numberOfTickets; }
    public void setNumberOfTickets(Integer numberOfTickets) { this.numberOfTickets = numberOfTickets; }
    public Integer getNumberOfGuests() { return numberOfTickets; }
    public void setNumberOfGuests(Integer numberOfGuests) {
        if (this.numberOfTickets == null && numberOfGuests != null) {
            this.numberOfTickets = numberOfGuests;
        }
    }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public BigDecimal getTotalAmount() { return amount; }
    public void setTotalAmount(BigDecimal totalAmount) {
        if (this.amount == null && totalAmount != null) {
            this.amount = totalAmount;
        }
    }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getBookingStatus() { return status; }
    public void setBookingStatus(String bookingStatus) {
        if ((this.status == null || this.status.isBlank()) && bookingStatus != null) {
            this.status = bookingStatus;
        }
    }
    public String getAttendeeName() { return attendeeName; }
    public void setAttendeeName(String attendeeName) { this.attendeeName = attendeeName; }
    public String getAttendeeEmail() { return attendeeEmail; }
    public void setAttendeeEmail(String attendeeEmail) { this.attendeeEmail = attendeeEmail; }
    public String getAttendeePhone() { return attendeePhone; }
    public void setAttendeePhone(String attendeePhone) { this.attendeePhone = attendeePhone; }

    public void setAttendee(Map<String, Object> attendee) {
        if (attendee == null) {
            return;
        }
        if ((this.attendeeName == null || this.attendeeName.isBlank()) && attendee.get("name") != null) {
            this.attendeeName = String.valueOf(attendee.get("name")).trim();
        }
        if ((this.attendeeEmail == null || this.attendeeEmail.isBlank()) && attendee.get("email") != null) {
            this.attendeeEmail = String.valueOf(attendee.get("email")).trim();
        }
        if ((this.attendeePhone == null || this.attendeePhone.isBlank()) && attendee.get("phone") != null) {
            this.attendeePhone = String.valueOf(attendee.get("phone")).trim();
        }
    }

    public String getSpecialRequests() { return specialRequests; }
    public void setSpecialRequests(String specialRequests) { this.specialRequests = specialRequests; }
    public String getPromoCode() { return promoCode; }
    public void setPromoCode(String promoCode) { this.promoCode = promoCode; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    public String getPaymentApp() { return paymentApp; }
    public void setPaymentApp(String paymentApp) { this.paymentApp = paymentApp; }
    public String getUpiId() { return upiId; }
    public void setUpiId(String upiId) { this.upiId = upiId; }
    public String getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }
    public String getRazorpayOrderId() { return razorpayOrderId; }
    public void setRazorpayOrderId(String razorpayOrderId) { this.razorpayOrderId = razorpayOrderId; }
    public String getRazorpayPaymentId() { return razorpayPaymentId; }
    public void setRazorpayPaymentId(String razorpayPaymentId) { this.razorpayPaymentId = razorpayPaymentId; }
    public String getEventName() { return eventName; }
    public void setEventName(String eventName) { this.eventName = eventName; }
    public String getCategoryName() { return categoryName; }
    public void setCategoryName(String categoryName) { this.categoryName = categoryName; }
    public String getEventLocation() { return eventLocation; }
    public void setEventLocation(String eventLocation) { this.eventLocation = eventLocation; }
    public String getEventImages() { return eventImages; }
    public void setEventImages(String eventImages) { this.eventImages = eventImages; }
    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}
