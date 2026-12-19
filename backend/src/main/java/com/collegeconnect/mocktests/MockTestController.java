package com.collegeconnect.mocktests;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.mocktests.MockTestService.AttemptResultDto;
import com.collegeconnect.mocktests.MockTestService.MockTestSummaryDto;
import com.collegeconnect.mocktests.MockTestService.StartAttemptDto;
import com.collegeconnect.mocktests.MockTestService.SubmitAttemptRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/mock-tests")
public class MockTestController {

    private final MockTestService mockTestService;

    public MockTestController(MockTestService mockTestService) {
        this.mockTestService = mockTestService;
    }

    @GetMapping
    public List<MockTestSummaryDto> listPublished(
            @RequestParam(required = false) MockTestCategory category,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) String q) {
        return mockTestService.listPublishedTests(category, departmentId, subjectId, q);
    }

    @PostMapping("/{testId}/start")
    public StartAttemptDto startTest(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long testId) {
        return mockTestService.startAttempt(user.getId(), testId);
    }

    @PostMapping("/attempts/{attemptId}/submit")
    public AttemptResultDto submitAttempt(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long attemptId,
            @Valid @RequestBody SubmitAttemptRequest request) {
        return mockTestService.submitAttempt(user.getId(), attemptId, request);
    }

    @GetMapping("/my-attempts")
    public List<AttemptResultDto> listMyAttempts(@AuthenticationPrincipal CustomUserDetails user) {
        return mockTestService.listMyAttempts(user.getId());
    }

    @GetMapping("/attempts/{attemptId}")
    public AttemptResultDto getMyAttemptDetail(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long attemptId) {
        return mockTestService.getMyAttemptDetail(user.getId(), attemptId);
    }
}
