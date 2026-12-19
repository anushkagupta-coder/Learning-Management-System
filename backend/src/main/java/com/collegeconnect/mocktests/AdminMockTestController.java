package com.collegeconnect.mocktests;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.mocktests.MockTestService.AdminMockTestDetailDto;
import com.collegeconnect.mocktests.MockTestService.MockTestRequest;
import com.collegeconnect.mocktests.MockTestService.MockTestSummaryDto;
import com.collegeconnect.mocktests.MockTestService.QuestionRequest;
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
@RequestMapping("/api/admin/mock-tests")
@PreAuthorize("hasRole('ADMIN')")
public class AdminMockTestController {

    private final MockTestService mockTestService;

    public AdminMockTestController(MockTestService mockTestService) {
        this.mockTestService = mockTestService;
    }

    @GetMapping
    public List<MockTestSummaryDto> listAll() {
        return mockTestService.listAllForAdmin();
    }

    @GetMapping("/{testId}")
    public AdminMockTestDetailDto getDetail(@PathVariable Long testId) {
        return mockTestService.getAdminDetail(testId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MockTestSummaryDto create(
            @Valid @RequestBody MockTestRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return mockTestService.createTest(request, admin);
    }

    @PutMapping("/{testId}")
    public MockTestSummaryDto update(
            @PathVariable Long testId,
            @Valid @RequestBody MockTestRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return mockTestService.updateTest(testId, request, admin);
    }

    @DeleteMapping("/{testId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @PathVariable Long testId,
            @AuthenticationPrincipal CustomUserDetails admin) {
        mockTestService.deleteTest(testId, admin);
    }

    @PostMapping("/{testId}/questions")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminMockTestDetailDto addQuestion(
            @PathVariable Long testId,
            @Valid @RequestBody QuestionRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return mockTestService.addQuestion(testId, request, admin);
    }

    @PutMapping("/questions/{questionId}")
    public AdminMockTestDetailDto updateQuestion(
            @PathVariable Long questionId,
            @Valid @RequestBody QuestionRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return mockTestService.updateQuestion(questionId, request, admin);
    }

    @DeleteMapping("/questions/{questionId}")
    public AdminMockTestDetailDto deleteQuestion(
            @PathVariable Long questionId,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return mockTestService.deleteQuestion(questionId, admin);
    }
}
