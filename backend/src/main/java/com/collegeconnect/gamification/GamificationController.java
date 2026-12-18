package com.collegeconnect.gamification;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.gamification.GamificationService.GamificationSummaryDto;
import com.collegeconnect.gamification.GamificationService.LogActivityRequest;
import com.collegeconnect.gamification.GamificationService.LogActivityResult;
import com.collegeconnect.gamification.GamificationService.UpdateDailyGoalRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/gamification")
public class GamificationController {

    private final GamificationService gamificationService;

    public GamificationController(GamificationService gamificationService) {
        this.gamificationService = gamificationService;
    }

    @GetMapping("/me")
    public GamificationSummaryDto getMyProgress(@AuthenticationPrincipal CustomUserDetails user) {
        return gamificationService.getMySummary(user.getId());
    }

    @PostMapping("/activities")
    @ResponseStatus(HttpStatus.CREATED)
    public LogActivityResult logActivity(
            @AuthenticationPrincipal CustomUserDetails user,
            @Valid @RequestBody LogActivityRequest request) {
        return gamificationService.logStudentActivity(user.getId(), request);
    }

    @PutMapping("/goal")
    public GamificationSummaryDto updateGoal(
            @AuthenticationPrincipal CustomUserDetails user,
            @Valid @RequestBody UpdateDailyGoalRequest request) {
        return gamificationService.updateDailyGoal(user.getId(), request);
    }
}
