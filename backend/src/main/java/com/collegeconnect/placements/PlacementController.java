package com.collegeconnect.placements;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.placements.CareerRoadmapService.CareerPathDto;
import com.collegeconnect.placements.CareerRoadmapService.CompleteSkillRequest;
import com.collegeconnect.placements.PlacementHubService.PlacementNewsDto;
import com.collegeconnect.placements.PlacementHubService.PlacementResourceDto;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/placements")
public class PlacementController {

    private final PlacementHubService hubService;
    private final CareerRoadmapService roadmapService;

    public PlacementController(PlacementHubService hubService, CareerRoadmapService roadmapService) {
        this.hubService = hubService;
        this.roadmapService = roadmapService;
    }

    // --- Placement News ---

    @GetMapping("/news")
    public List<PlacementNewsDto> listNews(
            @RequestParam(required = false) PlacementNewsType newsType,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) String q) {
        return hubService.listNews(newsType, departmentId, q);
    }

    // --- Placement Resources ---

    @GetMapping("/resources")
    public List<PlacementResourceDto> listResources(
            @AuthenticationPrincipal CustomUserDetails user,
            @RequestParam(required = false) PlacementResourceCategory category,
            @RequestParam(required = false) ResourceDifficulty difficulty,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "false") boolean bookmarkedOnly) {
        return hubService.listResources(user.getId(), category, difficulty, q, bookmarkedOnly);
    }

    @PostMapping("/resources/{id}/bookmark")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void bookmarkResource(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        hubService.bookmarkResource(user.getId(), id);
    }

    @DeleteMapping("/resources/{id}/bookmark")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unbookmarkResource(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        hubService.unbookmarkResource(user.getId(), id);
    }

    @PostMapping("/resources/{id}/study")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markResourceStudied(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        hubService.markResourceStudied(user.getId(), id);
    }

    // --- Career Roadmaps ---

    @GetMapping("/roadmaps")
    public List<CareerPathDto> listRoadmaps(@AuthenticationPrincipal CustomUserDetails user) {
        return roadmapService.listPathsForStudent(user.getId());
    }

    @GetMapping("/roadmaps/{pathId}")
    public CareerPathDto getRoadmap(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long pathId) {
        return roadmapService.getPathDetailForStudent(user.getId(), pathId);
    }

    @PostMapping("/roadmaps/{pathId}/enroll")
    public CareerPathDto enrollRoadmap(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long pathId) {
        return roadmapService.enrollStudent(user.getId(), pathId);
    }

    @PostMapping("/roadmaps/skills/{skillId}/complete")
    public CareerPathDto completeSkill(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long skillId,
            @Valid @RequestBody(required = false) CompleteSkillRequest request) {
        return roadmapService.completeSkill(user.getId(), skillId, request);
    }

    @DeleteMapping("/roadmaps/skills/{skillId}/complete")
    public CareerPathDto uncompleteSkill(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long skillId) {
        return roadmapService.uncompleteSkill(user.getId(), skillId);
    }
}
