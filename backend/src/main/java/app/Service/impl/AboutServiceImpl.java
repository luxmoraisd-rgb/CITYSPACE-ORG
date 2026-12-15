
package app.service.impl;

import org.springframework.stereotype.Service;

import app.dto.AboutDetailsResponse;
import app.service.AboutService;

@Service
public class AboutServiceImpl implements AboutService {

    @Override
    public AboutDetailsResponse getAboutDetails() {

        return new AboutDetailsResponse(
            "CitySpace",
            "1.0.0",
            "CitySpace is a platform that helps users discover and book sports venues, activities and experiences.",
            "CitySpace Team",
            "support@cityspace.com",
            "https://cityspace.com"
        );
    }
}
