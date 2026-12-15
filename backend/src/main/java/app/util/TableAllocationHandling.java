package app.util;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import app.dao.UserDiningDao;
import app.entity.AvailableTable;
import app.entity.BookingTableAllocation;
import app.entity.RestaurantTable;
import app.exception.TableNotAvailableException;

@Component
public class TableAllocationHandling {

    @Autowired
    private UserDiningDao userDao;

    @Transactional(rollbackFor = Exception.class)
    public AvailableTable allocateTables(
            String vendorId,
            String bookingId,
            String bookingDate,
            String slotId,
            int numberOfGuests,
            String zoneName) {
        return allocateTables(
                vendorId,
                bookingId,
                bookingDate,
                slotId,
                numberOfGuests,
                zoneName,
                null);
    }

    @Transactional(rollbackFor = Exception.class)
    public AvailableTable allocateTables(
            String vendorId,
            String bookingId,
            String bookingDate,
            String slotId,
            int numberOfGuests,
            String zoneName,
            String preferredTableId) {

        // 1. Validate guest count
        if (numberOfGuests <= 0) {
            throw new IllegalArgumentException(
                    "Number of guests must be greater than zero");
        }

        // 2. Lock tables based on seating preference
        List<RestaurantTable> lockedTables;

        if (zoneName == null || zoneName.isBlank()) {

            // No seating preference: lock tables across all zones
            lockedTables = userDao.getTablesForUpdate(vendorId);

        } else {

            // Seating preference selected: lock tables in that zone
            lockedTables = userDao.getTablesForUpdateByZone(
                    vendorId, zoneName);
        }

        if (lockedTables == null || lockedTables.isEmpty()) {
            throw new TableNotAvailableException(
                    "No tables are available in the selected seating preference");
        }

        // 3. Fetch available tables after acquiring locks
        List<AvailableTable> availableTables;

        if (zoneName == null || zoneName.isBlank()) {

            availableTables = userDao.getAvailableTables(
                    vendorId,
                    bookingDate,
                    slotId);

        } else {

            availableTables = userDao.getAvailableTablesByZone(
                    vendorId,
                    bookingDate,
                    slotId,
                    zoneName);
        }

        if (availableTables == null || availableTables.isEmpty()) {
            throw new TableNotAvailableException(
                    "No tables are available for the selected date and time slot");
        }

        // 4. Use preferred table if selected, otherwise smallest table that accommodates guests.
        AvailableTable selectedTable;
        if (preferredTableId != null && !preferredTableId.isBlank()) {
            String targetTable = preferredTableId.trim();
            AvailableTable matched = availableTables.stream()
                    .filter(table -> targetTable.equalsIgnoreCase(String.valueOf(table.getTableId()).trim())
                            || targetTable.equalsIgnoreCase(String.valueOf(table.getTableNumber()).trim()))
                    .findFirst()
                    .orElse(null);

            if (matched == null) {
                throw new TableNotAvailableException(
                        "Selected table is not available for this date, time slot, and seating zone");
            }
            if (matched.getCapacity() < numberOfGuests) {
                throw new TableNotAvailableException(
                        "Selected table accommodates up to "
                                + matched.getCapacity() + " guests");
            }
            selectedTable = matched;
        } else {
            selectedTable = availableTables.stream()
                    .filter(table -> table.getCapacity() >= numberOfGuests)
                    .findFirst()
                    .orElse(null);
        }

        if (selectedTable == null) {
            throw new TableNotAvailableException(
                    "No single table can accommodate "
                            + numberOfGuests + " guests");
        }

        // 5. Allocate the selected table
        saveAllocation(
                bookingId,
                selectedTable.getTableId(),
                slotId,
                bookingDate,
                numberOfGuests);

        return selectedTable;
    }

    private void saveAllocation(
            String bookingId,
            String tableId,
            String slotId,
            String bookingDate,
            int numberOfGuests) {

        BookingTableAllocation allocation =
                new BookingTableAllocation();

        allocation.setBookingTableAllocationId(
                generateTableAllocationId());

        allocation.setBookingId(bookingId);
        allocation.setTableId(tableId);
        allocation.setSlotId(slotId);
        allocation.setBookingDate(bookingDate);
        allocation.setNumberOfGuests(numberOfGuests);
        allocation.setBookingStatus("RESERVED");

        int rowsInserted = userDao.saveTableBooking(allocation);

        if (rowsInserted != 1) {
            throw new TableNotAvailableException(
                    "Failed to allocate the selected table");
        }
    }

    private String generateTableAllocationId() {

        String latestId = userDao.getLatestTableAllocationId();

        if (latestId == null) {
            return "CSBKTA001";
        }

        int nextNumber =
                Integer.parseInt(latestId.substring(6)) + 1;

        return String.format("CSBKTA%03d", nextNumber);
    }
}




