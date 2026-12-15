package app.Service;

import java.util.List;

import app.entity.Game;

public interface GameService {

    List<Game> getAllGames();

    Game getGameById(String id);

    List<Game> getGamesByActivityId(String activityId);

    Game createGame(Game game);

    Game updateGame(String id, Game game);

    boolean deleteGame(String id);
}