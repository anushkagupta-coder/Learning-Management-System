package com.collegeconnect.community;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.community.CommunityService.CreatePostRequest;
import com.collegeconnect.community.CommunityService.CreateReplyRequest;
import com.collegeconnect.community.CommunityService.CreateReportRequest;
import com.collegeconnect.community.CommunityService.PostDetailDto;
import com.collegeconnect.community.CommunityService.PostSummaryDto;
import com.collegeconnect.community.CommunityService.ReplyDto;
import com.collegeconnect.community.CommunityService.SolvePostRequest;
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
@RequestMapping("/api/community")
public class CommunityController {

    private final CommunityService communityService;

    public CommunityController(CommunityService communityService) {
        this.communityService = communityService;
    }

    @GetMapping("/posts")
    public List<PostSummaryDto> listPosts(
            @AuthenticationPrincipal CustomUserDetails user,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String subjectTag,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Boolean solved,
            @RequestParam(defaultValue = "false") boolean bookmarkedOnly) {
        return communityService.listPosts(user, q, subjectTag, departmentId, solved, bookmarkedOnly);
    }

    @GetMapping("/posts/{id}")
    public PostDetailDto getPost(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        return communityService.getPostDetail(user, id);
    }

    @PostMapping("/posts")
    @ResponseStatus(HttpStatus.CREATED)
    public PostSummaryDto createPost(
            @AuthenticationPrincipal CustomUserDetails user,
            @Valid @RequestBody CreatePostRequest request) {
        return communityService.createPost(user, request);
    }

    @DeleteMapping("/posts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePost(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        communityService.deletePost(user, id);
    }

    @PostMapping("/posts/{id}/upvote")
    public PostSummaryDto togglePostUpvote(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        return communityService.togglePostUpvote(user, id);
    }

    @PostMapping("/posts/{id}/bookmark")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void bookmarkPost(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        communityService.bookmarkPost(user.getId(), id);
    }

    @DeleteMapping("/posts/{id}/bookmark")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unbookmarkPost(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        communityService.unbookmarkPost(user.getId(), id);
    }

    @PostMapping("/posts/{id}/replies")
    @ResponseStatus(HttpStatus.CREATED)
    public ReplyDto addReply(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id,
            @Valid @RequestBody CreateReplyRequest request) {
        return communityService.addReply(user, id, request);
    }

    @PostMapping("/replies/{replyId}/upvote")
    public ReplyDto toggleReplyUpvote(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long replyId) {
        return communityService.toggleReplyUpvote(user, replyId);
    }

    @PostMapping("/posts/{postId}/solve")
    public PostDetailDto markSolved(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long postId,
            @RequestBody(required = false) SolvePostRequest request) {
        return communityService.markSolved(user, postId, request);
    }

    @PostMapping("/reports")
    @ResponseStatus(HttpStatus.CREATED)
    public void reportContent(
            @AuthenticationPrincipal CustomUserDetails user,
            @Valid @RequestBody CreateReportRequest request) {
        communityService.reportContent(user, request);
    }
}
