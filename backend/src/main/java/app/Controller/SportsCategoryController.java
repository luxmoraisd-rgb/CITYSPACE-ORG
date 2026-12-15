package app.Controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import app.dto.SportsCategoryResponseDto;
import app.Service.SportsCategoryService;

@RestController
@RequestMapping("/api/sports-categories")
@CrossOrigin
public class SportsCategoryController {

    private final SportsCategoryService sportsCategoryService;

    public SportsCategoryController(SportsCategoryService sportsCategoryService) {
        this.sportsCategoryService = sportsCategoryService;
    }

    @GetMapping
    public ResponseEntity<List<SportsCategoryResponseDto>> getAllCategories() {
        return ResponseEntity.ok(sportsCategoryService.getAllCategories());
    }
}