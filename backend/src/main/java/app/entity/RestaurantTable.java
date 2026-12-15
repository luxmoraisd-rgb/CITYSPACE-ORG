package app.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Data;

@Data
@Entity
@Table(name = "restaurant_table")
public class RestaurantTable {

    @Id
    @Column(name = "table_id")
    private String tableId;

    @Column(name = "vendor_id")
    private String vendorId;

    @Column(name = "table_number")
    private String tableNumber;

    @Column(name = "capacity")
    private int capacity;

    @Column(name = "table_status")
    private String tableStatus;

    @Column(name = "zone_name")
    private String zoneName;
}