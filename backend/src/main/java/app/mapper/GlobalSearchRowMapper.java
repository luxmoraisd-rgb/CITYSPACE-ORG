package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.dto.response.SearchItemResponse;

@Component
public class GlobalSearchRowMapper
        implements RowMapper<SearchItemResponse> {

    @Override
    public SearchItemResponse mapRow(
            ResultSet rs, int rowNum) throws SQLException {

        SearchItemResponse response = new SearchItemResponse();

        response.setId(rs.getString("id"));
        response.setName(rs.getString("name"));
        response.setType(rs.getString("type"));
        response.setLocation(rs.getString("location"));

        return response;
    }
}