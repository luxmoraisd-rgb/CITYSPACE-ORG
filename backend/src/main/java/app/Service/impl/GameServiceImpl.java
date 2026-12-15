package app.Service.impl;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;

import app.dao.GameDao;
import app.entity.Game;
import app.Service.GameService;

@Service
public class GameServiceImpl implements GameService {

    private final GameDao gameDao;

    public GameServiceImpl(GameDao gameDao) {
        this.gameDao = gameDao;
    }

    @Override
    public List<Game> getAllGames() {

        return gameDao.getAllGames();
    }

    @Override
    public Game getGameById(String id) {

        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("Game ID is required");
        }

        return gameDao.getGameById(id);
    }

    @Override
    public List<Game> getGamesByActivityId(String activityId) {

        if (activityId == null || activityId.isBlank()) {
            throw new IllegalArgumentException("Activity ID is required");
        }

        return gameDao.getGamesByActivityId(activityId);
    }

    @Override
    public Game createGame(Game game) {

        validateGame(game);

        game.setId(UUID.randomUUID().toString());

        int result = gameDao.createGame(game);

        if (result == 0) {
            throw new IllegalStateException("Game could not be created");
        }

        return gameDao.getGameById(game.getId());
    }

    @Override
    public Game updateGame(String id, Game game) {

        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("Game ID is required");
        }

        Game existingGame = gameDao.getGameById(id);

        if (existingGame == null) {
            return null;
        }

        validateGame(game);

        game.setId(id);

        int result = gameDao.updateGame(game);

        if (result == 0) {
            return null;
        }

        return gameDao.getGameById(id);
    }

    @Override
    public boolean deleteGame(String id) {

        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("Game ID is required");
        }

        Game existingGame = gameDao.getGameById(id);

        if (existingGame == null) {
            return false;
        }

        return gameDao.deleteGame(id) > 0;
    }

    private void validateGame(Game game) {

        if (game == null) {
            throw new IllegalArgumentException("Game details are required");
        }

        if (game.getActivityId() == null
                || game.getActivityId().isBlank()) {
            throw new IllegalArgumentException("Activity ID is required");
        }

        if (game.getActivityId().length() > 36) {
            throw new IllegalArgumentException(
                    "Activity ID cannot exceed 36 characters");
        }

        if (game.getName() == null || game.getName().isBlank()) {
            throw new IllegalArgumentException("Game name is required");
        }

        if (game.getName().length() > 150) {
            throw new IllegalArgumentException(
                    "Game name cannot exceed 150 characters");
        }

        if (game.getDescription() != null
                && game.getDescription().length() > 2000) {
            throw new IllegalArgumentException(
                    "Description cannot exceed 2000 characters");
        }

        if (game.getPrice() == null) {
            throw new IllegalArgumentException("Price is required");
        }

        if (game.getPrice().signum() < 0) {
            throw new IllegalArgumentException("Price cannot be negative");
        }

        if (game.getPrice().scale() > 2
                || game.getPrice().precision() - game.getPrice().scale() > 8) {
            throw new IllegalArgumentException(
                    "Price must fit DECIMAL(10,2)");
        }

        if (game.getImage() != null && game.getImage().length() > 1000) {
            throw new IllegalArgumentException(
                    "Image URL cannot exceed 1000 characters");
        }
    }
}