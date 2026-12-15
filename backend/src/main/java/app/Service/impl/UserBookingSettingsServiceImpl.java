
package app.service.impl;

import java.util.List;

import org.springframework.stereotype.Service;

import app.dao.UserBookingSettingsDao;
import app.dto.UserBookingSettingsResponse;
import app.service.UserBookingSettingsService;

@Service
public class UserBookingSettingsServiceImpl
        implements UserBookingSettingsService {

    private final UserBookingSettingsDao bookingDao;

    public UserBookingSettingsServiceImpl(
            UserBookingSettingsDao bookingDao) {
        this.bookingDao = bookingDao;
    }

    @Override
    public List<UserBookingSettingsResponse> getBookingsByUserId(
            String userId) {

        if (userId == null || userId.isBlank()) {
            throw new IllegalArgumentException("User ID is required");
        }

        return bookingDao.getBookingsByUserId(userId);
    }
}
