package app.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import app.dto.BookingTodayDto;
import app.service.BookingTodayUserService;

@RestController
@RequestMapping("/api/user/bookings")
public class BookingTodayUserController {

    private final BookingTodayUserService bookingTodayUserService;

    public BookingTodayUserController(
            BookingTodayUserService bookingTodayUserService) {

        this.bookingTodayUserService = bookingTodayUserService;
    }

    @GetMapping("/today")
    public ResponseEntity<List<BookingTodayDto>> getTodayBookings(

            @RequestParam(name = "userId") String userId,

            @RequestParam(name = "date")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate date) {

        List<BookingTodayDto> bookings =
                bookingTodayUserService.getTodayBookings(userId, date);

        return ResponseEntity.ok(bookings);
    }
}