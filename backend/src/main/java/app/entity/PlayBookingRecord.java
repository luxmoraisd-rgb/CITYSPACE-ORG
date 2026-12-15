package app.entity;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "play_bookings")
public class PlayBookingRecord {

    @Id
    @Column(name = "booking_id", nullable = false, length = 32)
    private String bookingId;

    @Column(name = "vendor_id", nullable = false)
    private String vendorId;

    @Column(name = "user_id", nullable = false)
    private String userId;

    @Column(name = "customer_name", nullable = false)
    private String customerName;

    @Column(name = "mobile_number", nullable = false)
    private String mobileNumber;

    @Column(name = "email", nullable = false)
    private String email;

    @Column(name = "state", nullable = false)
    private String state;

    @Column(name = "booking_details", columnDefinition = "TEXT")
    private String bookingDetails;

    @Column(name = "booking_date", nullable = false)
    private LocalDate bookingDate;

    @Column(name = "amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(name = "status", nullable = false)
    private String status;

    @Column(
        name = "created_at",
        insertable = false,
        updatable = false,
        columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP"
    )
    private LocalDateTime createdAt;
}
