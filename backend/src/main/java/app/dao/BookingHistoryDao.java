
package app.dao;

import java.util.List;

import app.dto.BookingHistoryResponse;

public interface BookingHistoryDao {

    List<BookingHistoryResponse> getBookingHistoryByUserId(String userId);

    void insertBookingHistory(String bookingId, String userId);
}


