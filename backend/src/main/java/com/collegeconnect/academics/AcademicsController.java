package com.collegeconnect.academics;

import com.collegeconnect.academics.AcademicsService.AcademicCatalogDto;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/academics")
public class AcademicsController {

    private final AcademicsService academicsService;

    public AcademicsController(AcademicsService academicsService) {
        this.academicsService = academicsService;
    }

    @GetMapping("/catalog")
    public AcademicCatalogDto getCatalog(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Long semesterId) {
        return academicsService.getCatalog(departmentId, semesterId);
    }
}
