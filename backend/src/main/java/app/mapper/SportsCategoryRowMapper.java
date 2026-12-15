package app.mapper;

import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.sql.SQLException;
import java.sql.Timestamp;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.dto.SportsCategoryResponseDto;

@Component
public class SportsCategoryRowMapper
        implements RowMapper<SportsCategoryResponseDto> {

    @Override
    public SportsCategoryResponseDto mapRow(
            ResultSet rs, int rowNum) throws SQLException {

        SportsCategoryResponseDto category =
                new SportsCategoryResponseDto();

        category.setId(getStringSafe(rs, "id", "category_id"));
        category.setCategoryName(getStringSafe(rs, "category_name", "category", "name", "sport_name"));
        category.setImageUrl(getStringSafe(rs, "image_url", "image", "category_image"));

        Boolean active = getBooleanSafe(rs, "is_active", "active", "status");
        category.setIsActive(active != null ? active : true);

        Timestamp createdAt = getTimestampSafe(rs, "created_at");
        if (createdAt != null) {
            category.setCreatedAt(createdAt.toLocalDateTime());
        }

        return category;
    }

    private String getStringSafe(ResultSet rs, String... columnNames) {
        for (String col : columnNames) {
            try {
                if (hasColumn(rs, col)) {
                    String val = rs.getString(col);
                    if (val != null) return val;
                }
            } catch (SQLException ignored) {}
        }
        return null;
    }

    private Boolean getBooleanSafe(ResultSet rs, String... columnNames) {
        for (String col : columnNames) {
            try {
                if (hasColumn(rs, col)) {
                    Object obj = rs.getObject(col);
                    if (obj instanceof Boolean b) return b;
                    if (obj instanceof Number n) return n.intValue() == 1;
                    if (obj instanceof String s) return "ACTIVE".equalsIgnoreCase(s) || "TRUE".equalsIgnoreCase(s) || "1".equals(s);
                }
            } catch (SQLException ignored) {}
        }
        return null;
    }

    private Timestamp getTimestampSafe(ResultSet rs, String col) {
        try {
            if (hasColumn(rs, col)) {
                return rs.getTimestamp(col);
            }
        } catch (SQLException ignored) {}
        return null;
    }

    private boolean hasColumn(ResultSet rs, String columnName) throws SQLException {
        ResultSetMetaData meta = rs.getMetaData();
        int count = meta.getColumnCount();
        for (int i = 1; i <= count; i++) {
            if (columnName.equalsIgnoreCase(meta.getColumnLabel(i))
                    || columnName.equalsIgnoreCase(meta.getColumnName(i))) {
                return true;
            }
        }
        return false;
    }
}