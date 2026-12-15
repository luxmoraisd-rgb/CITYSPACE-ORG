package app.dao;

import java.util.List;
import app.entity.Banner;

public interface BannerDao {

    List<Banner> getAll();

    Banner getById(String id);

    int save(Banner banner);

    int update(Banner banner);

    int delete(String id);
}