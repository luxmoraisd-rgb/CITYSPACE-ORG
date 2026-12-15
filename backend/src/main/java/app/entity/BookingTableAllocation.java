package app.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Data;

@Entity
@Data
@Table(name = "bookingtableallocation")
public class BookingTableAllocation {

    @Id
    @Column(name = "booking_table_allocation_id")
    private String bookingTableAllocationId;

    @Column(name = "booking_id")
    private String bookingId;

    @Column(name = "table_id")
    private String tableId;

    @Column(name = "slot_id")
    private String slotId;

    @Column(name = "booking_date")
    private String bookingDate;

    @Column(name = "number_of_guests")
    private int numberOfGuests;

    @Column(name = "booking_status")
    private String bookingStatus;
}