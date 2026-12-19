package com.collegeconnect.gamification;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.gamification.GamificationService.AchievementDto;
import com.collegeconnect.gamification.GamificationService.AchievementRequest;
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
@RequestMapping("/api/admin/achievements")
@PreAuthorize("hasRole('ADMIN')")
public class AdminGamificationController {

    private final GamificationService gamificationService;

    public AdminGamificationController(GamificationService gamificationService) {
        this.gamificationService = gamificationService;
    }

    @GetMapping
    public List<AchievementDto> listAll() {
        return gamificationService.listAllAchievementsForAdmin();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AchievementDto create(
            @Valid @RequestBody AchievementRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return gamificationService.createAchievement(request, admin);
    }

    @PutMapping("/{id}")
    public AchievementDto update(
            @PathVariable Long id,
            @Valid @RequestBody AchievementRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return gamificationService.updateAchievement(id, request, admin);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails admin) {
        gamificationService.deleteAchievement(id, admin);
    }
}
