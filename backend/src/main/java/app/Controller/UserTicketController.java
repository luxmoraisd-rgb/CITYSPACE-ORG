
package app.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import app.dto.UserTicketRequestDto;
import app.dto.UserTicketResponseDto;
import app.entity.UserTicket;
import app.service.UserTicketService;

@RestController
@RequestMapping("/api/user/help/ticket")
@CrossOrigin(origins = "*")
public class UserTicketController {

    private final UserTicketService userTicketService;

    public UserTicketController(
            UserTicketService userTicketService) {

        this.userTicketService = userTicketService;
    }

    // =========================================
    // POST - REGISTER USER TICKET
    // =========================================

    @PostMapping(
            value = "/register",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<UserTicketResponseDto> registerTicket(

            @RequestPart("ticket") UserTicketRequestDto request,

            @RequestPart(
                    value = "attachments",
                    required = false)
            List<MultipartFile> attachments) {

        UserTicketResponseDto response =
                userTicketService.registerTicket(
                        request,
                        attachments);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // =========================================
    // GET - USER TICKET LIST
    // =========================================

    @GetMapping("/list")
    public ResponseEntity<List<UserTicket>> getTicketList(
            @RequestParam String userId) {

        List<UserTicket> tickets =
                userTicketService.getTicketList(userId);

        return ResponseEntity.ok(tickets);
    }

    // =========================================
    // GET - USER TICKET BY ID
    // =========================================

    @GetMapping("/{ticketId}")
    public ResponseEntity<UserTicket> getTicketById(

            @PathVariable String ticketId,

            @RequestParam String userId) {

        UserTicket ticket =
                userTicketService.getTicketById(
                        ticketId,
                        userId);

        return ResponseEntity.ok(ticket);
    }
}
