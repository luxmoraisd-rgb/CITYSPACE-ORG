package app.dao.impl;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import app.dao.GameDao;
import app.entity.Game;
import app.mapper.GameRowMapper;

@Repository
public class GameDaoImpl implements GameDao {

    private final JdbcTemplate jdbcTemplate;

    @Value("${game.getAll}")
    private String getAllQuery;

    @Value("${game.getById}")
    private String getByIdQuery;

    @Value("${game.getByActivityId}")
    private String getByActivityIdQuery;

    @Value("${game.create}")
    private String createQuery;

    @Value("${game.update}")
    private String updateQuery;

    @Value("${game.delete}")
    private String deleteQuery;

    public GameDaoImpl(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public List<Game> getAllGames() {

        return jdbcTemplate.query(
                getAllQuery,
                new GameRowMapper()
        );
    }

    @Override
    public Game getGameById(String id) {

        List<Game> games = jdbcTemplate.query(
                getByIdQuery,
                new GameRowMapper(),
                id
        );

        return games.isEmpty() ? null : games.get(0);
    }

    @Override
    public List<Game> getGamesByActivityId(String activityId) {

        return jdbcTemplate.query(
                getByActivityIdQuery,
                new GameRowMapper(),
                activityId
        );
    }

    @Override
    public int createGame(Game game) {

        return jdbcTemplate.update(
                createQuery,
                game.getId(),
                game.getActivityId(),
                game.getName(),
                game.getDescription(),
                game.getPrice(),
                game.getImage()
        );
    }

    @Override
    public int updateGame(Game game) {

        return jdbcTemplate.update(
                updateQuery,
                game.getActivityId(),
                game.getName(),
                game.getDescription(),
                game.getPrice(),
                game.getImage(),
                game.getId()
        );
    }

    @Override
    public int deleteGame(String id) {

        return jdbcTemplate.update(deleteQuery, id);
    }
}