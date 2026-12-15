package app.dao;

import app.dto.ActivityDetailsResponseDto;

public interface ActivityDetailsDao {

    ActivityDetailsResponseDto findActivityDetailsById(String activityId);

}