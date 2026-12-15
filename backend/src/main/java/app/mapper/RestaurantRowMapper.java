package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.entity.RestaurantTable;

@Component
public class RestaurantRowMapper
        implements RowMapper<RestaurantTable> {

    @Override
    public RestaurantTable mapRow(
            ResultSet rs,
            int rowNum) throws SQLException {

        RestaurantTable table = new RestaurantTable();

        table.setTableId(rs.getString("table_id"));
        table.setVendorId(rs.getString("vendor_id"));
        table.setTableNumber(rs.getString("table_number"));
        table.setCapacity(rs.getInt("capacity"));
        table.setTableStatus(rs.getString("table_status"));
        table.setZoneName(rs.getString("zone_name"));

        return table;
    }
}


