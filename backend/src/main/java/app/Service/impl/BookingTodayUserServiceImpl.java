package app.service.impl;

import java.time.LocalDate;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import app.dao.BookingTodayUserDao;
import app.dto.BookingTodayDto;
import app.service.BookingTodayUserService;

@Service
public class BookingTodayUserServiceImpl
        implements BookingTodayUserService {

    private final BookingTodayUserDao bookingTodayUserDao;

    public BookingTodayUserServiceImpl(
            BookingTodayUserDao bookingTodayUserDao) {

        this.bookingTodayUserDao = bookingTodayUserDao;
    }

    @Override
    public List<BookingTodayDto> getTodayBookings(
            String userId, LocalDate date) {

        if (userId == null || userId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "User ID is required");
        }

        if (date == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Booking date is required");
        }

        return bookingTodayUserDao.getTodayBookings(
                userId.trim(), date);
    }
}