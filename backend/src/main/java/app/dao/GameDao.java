package app.dao;

import java.util.List;

import app.entity.Game;

public interface GameDao {

    List<Game> getAllGames();

    Game getGameById(String id);

    List<Game> getGamesByActivityId(String activityId);

    int createGame(Game game);

    int updateGame(Game game);

    int deleteGame(String id);
}