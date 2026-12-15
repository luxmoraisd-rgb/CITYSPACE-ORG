
package app.Controller;

import java.util.List;

import org.springframework.web.bind.annotation.*;

import app.Service.EventArtistService;
import app.entity.EventArtist;

@RestController
@RequestMapping("/api")
public class EventArtistController {

    private final EventArtistService artistService;

    public EventArtistController(EventArtistService artistService) {
        this.artistService = artistService;
    }

    @GetMapping("/event-artists")
    public List<EventArtist> getAllArtists() {
        return artistService.getAll();
    }

    @GetMapping("/events/{eventId}/artists")
    public List<EventArtist> getArtistsByEvent(
            @PathVariable String eventId) {
        return artistService.getByEventId(eventId);
    }

    @GetMapping("/event-artists/{artistId}")
    public EventArtist getArtist(@PathVariable Long artistId) {
        return artistService.getById(artistId);
    }

    @PostMapping("/events/{eventId}/artists")
    public String addArtist(
            @PathVariable String eventId,
            @RequestBody EventArtist artist) {
        artist.setEventId(eventId);
        return artistService.create(artist);
    }

    @PutMapping("/event-artists/{artistId}")
    public String updateArtist(
            @PathVariable Long artistId,
            @RequestBody EventArtist artist) {
        return artistService.update(artistId, artist);
    }

    @DeleteMapping("/event-artists/{artistId}")
    public String deleteArtist(@PathVariable Long artistId) {
        return artistService.delete(artistId);
    }
}
