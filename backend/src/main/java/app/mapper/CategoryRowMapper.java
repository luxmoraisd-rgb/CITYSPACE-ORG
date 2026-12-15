package app.mapper;

import java.sql.ResultSet;
import java.sql.SQLException;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import app.entity.Category;

@Component
public class CategoryRowMapper implements RowMapper<Category> {

    @Override
    public Category mapRow(ResultSet rs, int rowNum)
            throws SQLException {

        Category category = new Category();

        category.setCategoryId(
                rs.getString("category_id")
        );

        category.setParentCategory(
                rs.getString("parent_category")
        );

        category.setCategoryName(
                rs.getString("category_name")
        );

        category.setCategoryImage(
                rs.getString("category_image")
        );

        category.setLocation(
                rs.getString("location")
        );

        category.setDisplayOrder(
                rs.getInt("display_order")
        );

        category.setStatus(
                rs.getString("status")
        );

        return category;
    }
}