package com.collegeconnect.placements;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.placements.CareerRoadmapService.CareerPathDto;
import com.collegeconnect.placements.CareerRoadmapService.CareerPathRequest;
import com.collegeconnect.placements.CareerRoadmapService.ReorderLevelsRequest;
import com.collegeconnect.placements.CareerRoadmapService.RoadmapLevelRequest;
import com.collegeconnect.placements.CareerRoadmapService.RoadmapSkillRequest;
import com.collegeconnect.placements.PlacementHubService.PlacementNewsDto;
import com.collegeconnect.placements.PlacementHubService.PlacementNewsRequest;
import com.collegeconnect.placements.PlacementHubService.PlacementResourceDto;
import com.collegeconnect.placements.PlacementHubService.PlacementResourceRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/placements")
@PreAuthorize("hasRole('ADMIN')")
public class AdminPlacementController {

    private final PlacementHubService hubService;
    private final CareerRoadmapService roadmapService;

    public AdminPlacementController(PlacementHubService hubService, CareerRoadmapService roadmapService) {
        this.hubService = hubService;
        this.roadmapService = roadmapService;
    }

    // --- Placement News ---

    @PostMapping("/news")
    @ResponseStatus(HttpStatus.CREATED)
    public PlacementNewsDto createNews(
            @Valid @RequestBody PlacementNewsRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return hubService.createNews(request, admin);
    }

    @PutMapping("/news/{id}")
    public PlacementNewsDto updateNews(
            @PathVariable Long id,
            @Valid @RequestBody PlacementNewsRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return hubService.updateNews(id, request, admin);
    }

    @DeleteMapping("/news/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteNews(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails admin) {
        hubService.deleteNews(id, admin);
    }

    // --- Placement Resources ---

    @PostMapping("/resources")
    @ResponseStatus(HttpStatus.CREATED)
    public PlacementResourceDto createResource(
            @Valid @RequestBody PlacementResourceRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return hubService.createResource(request, admin);
    }

    @PutMapping("/resources/{id}")
    public PlacementResourceDto updateResource(
            @PathVariable Long id,
            @Valid @RequestBody PlacementResourceRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return hubService.updateResource(id, request, admin);
    }

    @DeleteMapping("/resources/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteResource(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails admin) {
        hubService.deleteResource(id, admin);
    }

    // --- Career Roadmaps ---

    @GetMapping("/roadmaps")
    public List<CareerPathDto> listAllRoadmaps() {
        return roadmapService.listAllPathsForAdmin();
    }

    @PostMapping("/roadmaps")
    @ResponseStatus(HttpStatus.CREATED)
    public CareerPathDto createPath(
            @Valid @RequestBody CareerPathRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return roadmapService.createPath(request, admin);
    }

    @PutMapping("/roadmaps/{pathId}")
    public CareerPathDto updatePath(
            @PathVariable Long pathId,
            @Valid @RequestBody CareerPathRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return roadmapService.updatePath(pathId, request, admin);
    }

    @DeleteMapping("/roadmaps/{pathId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePath(
            @PathVariable Long pathId,
            @AuthenticationPrincipal CustomUserDetails admin) {
        roadmapService.deletePath(pathId, admin);
    }

    @PostMapping("/roadmaps/{pathId}/levels")
    @ResponseStatus(HttpStatus.CREATED)
    public CareerPathDto addLevel(
            @PathVariable Long pathId,
            @Valid @RequestBody RoadmapLevelRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return roadmapService.addLevel(pathId, request, admin);
    }

    @PutMapping("/roadmaps/levels/{levelId}")
    public CareerPathDto updateLevel(
            @PathVariable Long levelId,
            @Valid @RequestBody RoadmapLevelRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return roadmapService.updateLevel(levelId, request, admin);
    }

    @PutMapping("/roadmaps/{pathId}/levels/reorder")
    public CareerPathDto reorderLevels(
            @PathVariable Long pathId,
            @Valid @RequestBody ReorderLevelsRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return roadmapService.reorderLevels(pathId, request, admin);
    }

    @DeleteMapping("/roadmaps/levels/{levelId}")
    public CareerPathDto deleteLevel(
            @PathVariable Long levelId,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return roadmapService.deleteLevel(levelId, admin);
    }

    @PostMapping("/roadmaps/levels/{levelId}/skills")
    @ResponseStatus(HttpStatus.CREATED)
    public CareerPathDto addSkill(
            @PathVariable Long levelId,
            @Valid @RequestBody RoadmapSkillRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return roadmapService.addSkill(levelId, request, admin);
    }

    @PutMapping("/roadmaps/skills/{skillId}")
    public CareerPathDto updateSkill(
            @PathVariable Long skillId,
            @Valid @RequestBody RoadmapSkillRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return roadmapService.updateSkill(skillId, request, admin);
    }

    @DeleteMapping("/roadmaps/skills/{skillId}")
    public CareerPathDto deleteSkill(
            @PathVariable Long skillId,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return roadmapService.deleteSkill(skillId, admin);
    }
}
