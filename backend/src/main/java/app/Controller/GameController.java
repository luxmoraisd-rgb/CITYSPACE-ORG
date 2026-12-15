package app.Controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import app.entity.Game;
import app.Service.GameService;

@RestController
@RequestMapping("/api/games")
@CrossOrigin(origins = "http://localhost:5173")
public class GameController {

    private final GameService gameService;

    public GameController(GameService gameService) {
        this.gameService = gameService;
    }

    // Get all games
    @GetMapping
    public ResponseEntity<List<Game>> getAllGames() {

        return ResponseEntity.ok(gameService.getAllGames());
    }

    // Get game by ID
    @GetMapping("/{id}")
    public ResponseEntity<Game> getGameById(
            @PathVariable String id) {

        Game game = gameService.getGameById(id);

        if (game == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(game);
    }

    // Get games by activity ID
    @GetMapping("/activity/{activityId}")
    public ResponseEntity<List<Game>> getGamesByActivityId(
            @PathVariable String activityId) {

        return ResponseEntity.ok(
                gameService.getGamesByActivityId(activityId)
        );
    }

    // Create game
    @PostMapping
    public ResponseEntity<?> createGame(
            @Valid @RequestBody Game game) {

        try {
            Game createdGame = gameService.createGame(game);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(createdGame);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Update game
    @PutMapping("/{id}")
    public ResponseEntity<?> updateGame(
            @PathVariable String id,
            @Valid @RequestBody Game game) {

        try {
            Game updatedGame = gameService.updateGame(id, game);

            if (updatedGame == null) {
                return ResponseEntity.notFound().build();
            }

            return ResponseEntity.ok(updatedGame);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Delete game
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteGame(
            @PathVariable String id) {

        try {
            boolean deleted = gameService.deleteGame(id);

            if (!deleted) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("Game not found");
            }

            return ResponseEntity.ok("Game deleted successfully");

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}