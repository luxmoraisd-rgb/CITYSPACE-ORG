
package app.Controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import app.dto.PlayBookingMembersRequestDto;
import app.dto.PlayBookingMembersResponseDto;
import app.Service.PlayBookingMembersService;

@RestController
@RequestMapping("/api/booking-members")
@CrossOrigin
public class PlayBookingMembersController {

    private final PlayBookingMembersService bookingMembersService;

    public PlayBookingMembersController(
            PlayBookingMembersService bookingMembersService) {
        this.bookingMembersService = bookingMembersService;
    }

    // Get all booking members
    @GetMapping
    public ResponseEntity<List<PlayBookingMembersResponseDto>> getAll() {

        return ResponseEntity.ok(
                bookingMembersService.getAllBookingMembers()
        );
    }

    // Get booking member by ID
    @GetMapping("/{id}")
    public ResponseEntity<PlayBookingMembersResponseDto> getById(
            @PathVariable Long id) {

        PlayBookingMembersResponseDto response =
                bookingMembersService.getBookingMembersById(id);

        return response != null
                ? ResponseEntity.ok(response)
                : ResponseEntity.notFound().build();
    }

    // Get members by booking ID
    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<List<PlayBookingMembersResponseDto>> getByBookingId(
            @PathVariable Long bookingId) {

        return ResponseEntity.ok(
                bookingMembersService.getBookingMembersByBookingId(bookingId)
        );
    }

    // Create booking member
    @PostMapping
    public ResponseEntity<PlayBookingMembersResponseDto> create(
            @Valid @RequestBody PlayBookingMembersRequestDto request) {

        PlayBookingMembersResponseDto response =
                bookingMembersService.createBookingMember(request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Update booking member
    @PutMapping("/{id}")
    public ResponseEntity<PlayBookingMembersResponseDto> update(
            @PathVariable Long id,
            @Valid @RequestBody PlayBookingMembersRequestDto request) {

        PlayBookingMembersResponseDto response =
                bookingMembersService.updateBookingMember(id, request);

        return response != null
                ? ResponseEntity.ok(response)
                : ResponseEntity.notFound().build();
    }

    // Delete booking member
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {

        boolean deleted =
                bookingMembersService.deleteBookingMember(id);

        return deleted
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }
}
