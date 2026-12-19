package com.collegeconnect.community;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.community.CommunityService.AdminReportDto;
import com.collegeconnect.community.CommunityService.PostSummaryDto;
import com.collegeconnect.community.CommunityService.RestrictionDto;
import com.collegeconnect.community.CommunityService.RestrictionRequest;
import com.collegeconnect.community.CommunityService.ReviewReportRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/community")
@PreAuthorize("hasRole('ADMIN')")
public class AdminCommunityController {

    private final CommunityService communityService;

    public AdminCommunityController(CommunityService communityService) {
        this.communityService = communityService;
    }

    @PostMapping("/posts/{id}/pin")
    public PostSummaryDto togglePin(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return communityService.togglePin(id, admin);
    }

    @DeleteMapping("/posts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removePost(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails admin) {
        communityService.deletePost(admin, id);
    }

    @DeleteMapping("/replies/{replyId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeReply(
            @PathVariable Long replyId,
            @AuthenticationPrincipal CustomUserDetails admin) {
        communityService.deleteReplyByAdmin(replyId, admin);
    }

    @GetMapping("/reports")
    public List<AdminReportDto> listReports(@RequestParam(required = false) ReportStatus status) {
        return communityService.listReports(status);
    }

    @PatchMapping("/reports/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reviewReport(
            @PathVariable Long id,
            @Valid @RequestBody ReviewReportRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        communityService.reviewReport(id, request, admin);
    }

    @GetMapping("/restrictions")
    public List<RestrictionDto> listRestrictions() {
        return communityService.listActiveRestrictions();
    }

    @PostMapping("/restrictions")
    @ResponseStatus(HttpStatus.CREATED)
    public RestrictionDto restrictUser(
            @Valid @RequestBody RestrictionRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return communityService.restrictUser(request, admin);
    }

    @DeleteMapping("/restrictions/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unrestrictUser(
            @PathVariable Long userId,
            @AuthenticationPrincipal CustomUserDetails admin) {
        communityService.unrestrictUser(userId, admin);
    }
}
