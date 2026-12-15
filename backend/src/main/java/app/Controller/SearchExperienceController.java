package app.Controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import app.dto.response.GlobalSearchResponse;
import app.Service.SearchExperienceService;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/user")
public class SearchExperienceController {

    @Autowired
    private SearchExperienceService searchExperienceService;

    // Global Search API
    @GetMapping("/search")
    public ResponseEntity<GlobalSearchResponse> globalSearch(

            @RequestParam String keyword,

            @RequestParam(defaultValue = "0") int page,

            @RequestParam(defaultValue = "10") int size) {

        GlobalSearchResponse response =
                searchExperienceService.globalSearch(
                        keyword,
                        page,
                        size);

        return ResponseEntity.ok(response);
    }
}