package app.dao;

import java.time.LocalDate;
import java.util.List;

import app.dto.BookingTodayDto;

public interface BookingTodayUserDao {

    List<BookingTodayDto> getTodayBookings(
            String userId, LocalDate date);
}