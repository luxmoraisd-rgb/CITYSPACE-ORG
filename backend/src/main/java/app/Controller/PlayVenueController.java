
package app.Controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import app.entity.PlayVenue;
import app.Service.PlayVenueService;

@RestController
@RequestMapping("/api/play-venues")
@CrossOrigin
public class PlayVenueController {

    private final PlayVenueService playVenueService;

    public PlayVenueController(PlayVenueService playVenueService) {
        this.playVenueService = playVenueService;
    }

    // Get all play venues
    @GetMapping
    public ResponseEntity<List<PlayVenue>> getAll() {

        return ResponseEntity.ok(playVenueService.getAll());
    }

    // Get play venue by ID
    @GetMapping("/{id}")
    public ResponseEntity<PlayVenue> getById(@PathVariable String id) {

        PlayVenue playVenue = playVenueService.getById(id);

        if (playVenue == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(playVenue);
    }

    // Create play venue
    @PostMapping
    public ResponseEntity<PlayVenue> save(
            @RequestBody PlayVenue playVenue) {

        PlayVenue savedVenue = playVenueService.save(playVenue);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(savedVenue);
    }

    // Update play venue
    @PutMapping("/{id}")
    public ResponseEntity<PlayVenue> update(
            @PathVariable String id,
            @RequestBody PlayVenue playVenue) {

        PlayVenue updatedVenue =
                playVenueService.update(id, playVenue);

        if (updatedVenue == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(updatedVenue);
    }

    // Delete play venue
    @DeleteMapping("/{id}")
    public ResponseEntity<String> delete(
            @PathVariable String id) {

        boolean deleted = playVenueService.delete(id);

        if (!deleted) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Play venue not found");
        }

        return ResponseEntity.ok("Play venue deleted successfully");
    }
}
