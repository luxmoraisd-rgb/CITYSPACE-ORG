package app.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Data;

@Data
@Entity
@Table(name = "time_slot")
public class TimeSlot {

    @Id
    @Column(name = "slot_id")
    private String slotId;

    @Column(name = "vendor_id")
    private String vendorId;

    @Column(name = "slot_date")
    private String slotDate;

    @Column(name = "slot_start_time")
    private String slotStartTime;

    @Column(name = "slot_end_time")
    private String slotEndTime;

    @Column(name = "status")
    private String status;
}

