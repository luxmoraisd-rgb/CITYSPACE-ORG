
package app.service;

import java.time.LocalDate;
import java.util.List;

import app.dto.BookingTodayDto;

public interface BookingTodayUserService {

    List<BookingTodayDto> getTodayBookings(
            String userId, LocalDate date);
}
