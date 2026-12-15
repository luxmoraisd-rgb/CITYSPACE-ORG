package app.Service.impl;

import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.dao.MyBookingsDao;
import app.Service.MyBookingsService;

@Service
public class MyBookingsServiceImpl implements MyBookingsService {

    private final MyBookingsDao myBookingsDao;

    public MyBookingsServiceImpl(MyBookingsDao myBookingsDao) {
        this.myBookingsDao = myBookingsDao;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getBookingsByUserId(String userId) {

        if (userId == null || userId.isBlank()) {
            throw new IllegalArgumentException("User ID is required");
        }

        return myBookingsDao.findBookingsByUserId(userId);
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getBookingByUserIdAndBookingId(
            String userId, String bookingId) {

        if (userId == null || userId.isBlank()) {
            throw new IllegalArgumentException("User ID is required");
        }

        if (bookingId == null || bookingId.isBlank()) {
            throw new IllegalArgumentException("Booking ID is required");
        }

        return myBookingsDao
                .findBookingByUserIdAndBookingId(userId, bookingId)
                .orElseThrow(() -> new BookingNotFoundException(
                        "Booking not found for this user"));
    }

    public static class BookingNotFoundException extends RuntimeException {

        private static final long serialVersionUID = 1L;

        public BookingNotFoundException(String message) {
            super(message);
        }
    }
}