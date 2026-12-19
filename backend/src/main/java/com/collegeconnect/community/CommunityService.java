package com.collegeconnect.community;

import com.collegeconnect.academics.Department;
import com.collegeconnect.academics.DepartmentRepository;
import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.auth.User;
import com.collegeconnect.auth.UserRepository;
import com.collegeconnect.common.audit.AuditLogService;
import com.collegeconnect.common.exception.ApiException;
import com.collegeconnect.common.exception.ResourceNotFoundException;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CommunityService {

    public record ReplyDto(
            Long id,
            Long postId,
            String authorDisplayName,
            boolean anonymous,
            boolean mine,
            String content,
            int upvoteCount,
            boolean upvotedByMe,
            boolean accepted,
            boolean canDelete,
            Instant createdAt
    ) {}

    public record PostSummaryDto(
            Long id,
            String title,
            String content,
            String subjectTag,
            Long departmentId,
            String departmentName,
            String authorDisplayName,
            boolean anonymous,
            boolean mine,
            boolean pinned,
            boolean solved,
            Long acceptedReplyId,
            int upvoteCount,
            int replyCount,
            boolean upvotedByMe,
            boolean bookmarkedByMe,
            boolean canSolve,
            boolean canDelete,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record PostDetailDto(
            PostSummaryDto post,
            List<ReplyDto> replies
    ) {}

    public record CreatePostRequest(
            @NotBlank @Size(min = 4, max = 180) String title,
            @NotBlank @Size(min = 10, max = 4000) String content,
            @NotBlank @Size(min = 2, max = 60) String subjectTag,
            Long departmentId,
            Boolean anonymous
    ) {}

    public record CreateReplyRequest(
            @NotBlank @Size(min = 2, max = 3000) String content,
            Boolean anonymous
    ) {}

    public record SolvePostRequest(
            Long acceptedReplyId
    ) {}

    public record CreateReportRequest(
            Long postId,
            Long replyId,
            @NotBlank @Size(min = 3, max = 120) String reason,
            @Size(max = 600) String details
    ) {}

    public record AdminReportDto(
            Long id,
            ReportStatus status,
            String reason,
            String details,
            Long postId,
            String postTitle,
            Long replyId,
            String targetSnippet,
            Long targetAuthorId,
            String targetAuthorName,
            String reporterName,
            String reviewNote,
            Instant createdAt,
            Instant reviewedAt
    ) {}

    public record ReviewReportRequest(
            @NotNull ReportStatus status,
            @Size(max = 400) String reviewNote,
            Boolean removeTarget
    ) {}

    public record RestrictionRequest(
            @NotNull Long userId,
            @NotBlank @Size(min = 3, max = 400) String reason
    ) {}

    public record RestrictionDto(
            Long id,
            Long userId,
            String userName,
            String reason,
            boolean active,
            Instant restrictedAt
    ) {}

    private final CommunityPostRepository postRepository;
    private final CommunityReplyRepository replyRepository;
    private final CommunityPostUpvoteRepository postUpvoteRepository;
    private final CommunityReplyUpvoteRepository replyUpvoteRepository;
    private final CommunityBookmarkRepository bookmarkRepository;
    private final CommunityReportRepository reportRepository;
    private final CommunityRestrictionRepository restrictionRepository;
    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    public CommunityService(
            CommunityPostRepository postRepository,
            CommunityReplyRepository replyRepository,
            CommunityPostUpvoteRepository postUpvoteRepository,
            CommunityReplyUpvoteRepository replyUpvoteRepository,
            CommunityBookmarkRepository bookmarkRepository,
            CommunityReportRepository reportRepository,
            CommunityRestrictionRepository restrictionRepository,
            DepartmentRepository departmentRepository,
            UserRepository userRepository,
            AuditLogService auditLogService) {
        this.postRepository = postRepository;
        this.replyRepository = replyRepository;
        this.postUpvoteRepository = postUpvoteRepository;
        this.replyUpvoteRepository = replyUpvoteRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.reportRepository = reportRepository;
        this.restrictionRepository = restrictionRepository;
        this.departmentRepository = departmentRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<PostSummaryDto> listPosts(
            CustomUserDetails user,
            String q,
            String subjectTag,
            Long departmentId,
            Boolean solved,
            boolean bookmarkedOnly) {
        String tagFilter = (subjectTag != null && !subjectTag.isBlank()) ? subjectTag.trim().toLowerCase() : null;
        String searchPattern = (q != null && !q.isBlank()) ? "%" + q.trim().toLowerCase() + "%" : null;

        Set<Long> upvotedIds = postUpvoteRepository.findByUserId(user.getId()).stream()
                .map(u -> u.getPost().getId())
                .collect(Collectors.toSet());
        Set<Long> bookmarkedIds = bookmarkRepository.findByStudentId(user.getId()).stream()
                .map(b -> b.getPost().getId())
                .collect(Collectors.toSet());

        boolean isAdmin = isAdmin(user);

        return postRepository.searchPosts(tagFilter, departmentId, solved, searchPattern).stream()
                .filter(p -> !bookmarkedOnly || bookmarkedIds.contains(p.getId()))
                .map(p -> toPostSummaryDto(p, user.getId(), isAdmin,
                        upvotedIds.contains(p.getId()), bookmarkedIds.contains(p.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public PostDetailDto getPostDetail(CustomUserDetails user, Long postId) {
        CommunityPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Discussion post not found"));
        boolean isAdmin = isAdmin(user);
        boolean upvoted = postUpvoteRepository.findByUserIdAndPostId(user.getId(), postId).isPresent();
        boolean bookmarked = bookmarkRepository.findByStudentIdAndPostId(user.getId(), postId).isPresent();

        Set<Long> upvotedReplyIds = replyUpvoteRepository.findByUserId(user.getId()).stream()
                .map(u -> u.getReply().getId())
                .collect(Collectors.toSet());

        List<ReplyDto> replies = replyRepository.findDetailedByPostId(postId).stream()
                .map(r -> toReplyDto(r, user.getId(), isAdmin, upvotedReplyIds.contains(r.getId())))
                .toList();

        return new PostDetailDto(toPostSummaryDto(post, user.getId(), isAdmin, upvoted, bookmarked), replies);
    }

    @Transactional
    public PostSummaryDto createPost(CustomUserDetails user, CreatePostRequest req) {
        assertNotRestricted(user.getId());
        User author = userRepository.findById(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        CommunityPost post = new CommunityPost();
        post.setAuthor(author);
        post.setTitle(req.title().trim());
        post.setContent(req.content().trim());
        post.setSubjectTag(req.subjectTag().trim());
        post.setAnonymous(Boolean.TRUE.equals(req.anonymous()));

        if (req.departmentId() != null) {
            Department dept = departmentRepository.findById(req.departmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Department not found"));
            post.setDepartment(dept);
        }

        post = postRepository.save(post);
        return toPostSummaryDto(post, user.getId(), isAdmin(user), false, false);
    }

    @Transactional
    public void deletePost(CustomUserDetails user, Long postId) {
        CommunityPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Discussion post not found"));
        boolean isAdmin = isAdmin(user);
        if (!isAdmin && !post.getAuthor().getId().equals(user.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You can only delete your own discussion posts.");
        }
        deletePostInternal(post);
        if (isAdmin) {
            auditLogService.record(user.getId(), user.getUsername(), "COMMUNITY_POST_REMOVED", "CommunityPost",
                    String.valueOf(postId), "Removed community post: " + post.getTitle());
        }
    }

    @Transactional
    public PostSummaryDto togglePostUpvote(CustomUserDetails user, Long postId) {
        CommunityPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Discussion post not found"));
        var existing = postUpvoteRepository.findByUserIdAndPostId(user.getId(), postId);
        boolean upvoted;
        if (existing.isPresent()) {
            postUpvoteRepository.delete(existing.get());
            post.setUpvoteCount(Math.max(0, post.getUpvoteCount() - 1));
            upvoted = false;
        } else {
            CommunityPostUpvote up = new CommunityPostUpvote();
            up.setUser(userRepository.getReferenceById(user.getId()));
            up.setPost(post);
            postUpvoteRepository.save(up);
            post.setUpvoteCount(post.getUpvoteCount() + 1);
            upvoted = true;
        }
        post = postRepository.save(post);
        boolean bookmarked = bookmarkRepository.findByStudentIdAndPostId(user.getId(), postId).isPresent();
        return toPostSummaryDto(post, user.getId(), isAdmin(user), upvoted, bookmarked);
    }

    @Transactional
    public void bookmarkPost(Long userId, Long postId) {
        if (bookmarkRepository.findByStudentIdAndPostId(userId, postId).isPresent()) {
            return;
        }
        CommunityPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Discussion post not found"));
        CommunityBookmark bm = new CommunityBookmark();
        bm.setStudent(userRepository.getReferenceById(userId));
        bm.setPost(post);
        bookmarkRepository.save(bm);
    }

    @Transactional
    public void unbookmarkPost(Long userId, Long postId) {
        bookmarkRepository.deleteByStudentIdAndPostId(userId, postId);
    }

    @Transactional
    public ReplyDto addReply(CustomUserDetails user, Long postId, CreateReplyRequest req) {
        assertNotRestricted(user.getId());
        CommunityPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Discussion post not found"));

        CommunityReply reply = new CommunityReply();
        reply.setPost(post);
        reply.setAuthor(userRepository.getReferenceById(user.getId()));
        reply.setContent(req.content().trim());
        reply.setAnonymous(Boolean.TRUE.equals(req.anonymous()));
        reply = replyRepository.save(reply);

        post.setReplyCount(post.getReplyCount() + 1);
        postRepository.save(post);

        return toReplyDto(reply, user.getId(), isAdmin(user), false);
    }

    @Transactional
    public ReplyDto toggleReplyUpvote(CustomUserDetails user, Long replyId) {
        CommunityReply reply = replyRepository.findById(replyId)
                .orElseThrow(() -> new ResourceNotFoundException("Reply not found"));
        var existing = replyUpvoteRepository.findByUserIdAndReplyId(user.getId(), replyId);
        boolean upvoted;
        if (existing.isPresent()) {
            replyUpvoteRepository.delete(existing.get());
            reply.setUpvoteCount(Math.max(0, reply.getUpvoteCount() - 1));
            upvoted = false;
        } else {
            CommunityReplyUpvote up = new CommunityReplyUpvote();
            up.setUser(userRepository.getReferenceById(user.getId()));
            up.setReply(reply);
            replyUpvoteRepository.save(up);
            reply.setUpvoteCount(reply.getUpvoteCount() + 1);
            upvoted = true;
        }
        reply = replyRepository.save(reply);
        return toReplyDto(reply, user.getId(), isAdmin(user), upvoted);
    }

    @Transactional
    public PostDetailDto markSolved(CustomUserDetails user, Long postId, SolvePostRequest req) {
        CommunityPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Discussion post not found"));
        boolean isAdmin = isAdmin(user);
        if (!isAdmin && !post.getAuthor().getId().equals(user.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the question author or an administrator can mark this solved.");
        }

        Long acceptedId = req != null ? req.acceptedReplyId() : null;
        if (acceptedId != null) {
            List<CommunityReply> replies = replyRepository.findDetailedByPostId(postId);
            boolean belongs = replies.stream().anyMatch(r -> r.getId().equals(acceptedId));
            if (!belongs) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Selected reply does not belong to this post.");
            }
            for (CommunityReply r : replies) {
                r.setAccepted(r.getId().equals(acceptedId));
            }
            replyRepository.saveAll(replies);
            post.setAcceptedReplyId(acceptedId);
        }

        post.setSolved(true);
        postRepository.save(post);
        return getPostDetail(user, postId);
    }

    @Transactional
    public void reportContent(CustomUserDetails user, CreateReportRequest req) {
        if (req.postId() == null && req.replyId() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Specify either postId or replyId to report.");
        }
        CommunityReport report = new CommunityReport();
        report.setReporter(userRepository.getReferenceById(user.getId()));
        report.setReason(req.reason().trim());
        report.setDetails(req.details() != null && !req.details().isBlank() ? req.details().trim() : null);

        if (req.replyId() != null) {
            CommunityReply reply = replyRepository.findById(req.replyId())
                    .orElseThrow(() -> new ResourceNotFoundException("Reply not found"));
            report.setReply(reply);
            report.setPost(reply.getPost());
        } else {
            CommunityPost post = postRepository.findById(req.postId())
                    .orElseThrow(() -> new ResourceNotFoundException("Discussion post not found"));
            report.setPost(post);
        }
        reportRepository.save(report);
    }

    // --- Admin Moderation ---

    @Transactional
    public PostSummaryDto togglePin(Long postId, CustomUserDetails admin) {
        CommunityPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Discussion post not found"));
        post.setPinned(!post.isPinned());
        post = postRepository.save(post);

        auditLogService.record(admin.getId(), admin.getUsername(),
                post.isPinned() ? "COMMUNITY_POST_PINNED" : "COMMUNITY_POST_UNPINNED",
                "CommunityPost", String.valueOf(postId), post.getTitle());

        boolean upvoted = postUpvoteRepository.findByUserIdAndPostId(admin.getId(), postId).isPresent();
        boolean bookmarked = bookmarkRepository.findByStudentIdAndPostId(admin.getId(), postId).isPresent();
        return toPostSummaryDto(post, admin.getId(), true, upvoted, bookmarked);
    }

    @Transactional
    public void deleteReplyByAdmin(Long replyId, CustomUserDetails admin) {
        CommunityReply reply = replyRepository.findById(replyId)
                .orElseThrow(() -> new ResourceNotFoundException("Reply not found"));
        deleteReplyInternal(reply);
        auditLogService.record(admin.getId(), admin.getUsername(), "COMMUNITY_REPLY_REMOVED", "CommunityReply",
                String.valueOf(replyId), "Removed community reply on post #" + reply.getPost().getId());
    }

    @Transactional(readOnly = true)
    public List<AdminReportDto> listReports(ReportStatus status) {
        return reportRepository.findDetailedByStatus(status).stream()
                .map(r -> {
                    CommunityReply rep = r.getReply();
                    CommunityPost post = r.getPost();
                    User targetAuthor = rep != null ? rep.getAuthor() : (post != null ? post.getAuthor() : null);
                    String snippet = rep != null ? rep.getContent() : (post != null ? post.getContent() : "");
                    return new AdminReportDto(
                            r.getId(),
                            r.getStatus(),
                            r.getReason(),
                            r.getDetails(),
                            post != null ? post.getId() : null,
                            post != null ? post.getTitle() : null,
                            rep != null ? rep.getId() : null,
                            snippet.length() > 160 ? snippet.substring(0, 160) + "..." : snippet,
                            targetAuthor != null ? targetAuthor.getId() : null,
                            targetAuthor != null ? targetAuthor.getFullName() : null,
                            r.getReporter().getFullName(),
                            r.getReviewNote(),
                            r.getCreatedAt(),
                            r.getReviewedAt()
                    );
                })
                .toList();
    }

    @Transactional
    public void reviewReport(Long reportId, ReviewReportRequest req, CustomUserDetails admin) {
        CommunityReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found"));
        report.setStatus(req.status());
        report.setReviewNote(req.reviewNote() != null ? req.reviewNote().trim() : null);
        report.setReviewedBy(userRepository.getReferenceById(admin.getId()));
        report.setReviewedAt(Instant.now());
        reportRepository.save(report);

        if (Boolean.TRUE.equals(req.removeTarget())) {
            if (report.getReply() != null) {
                deleteReplyInternal(report.getReply());
            } else if (report.getPost() != null) {
                deletePostInternal(report.getPost());
            }
        }

        auditLogService.record(admin.getId(), admin.getUsername(), "COMMUNITY_REPORT_REVIEWED", "CommunityReport",
                String.valueOf(reportId), "Marked report " + req.status() + (Boolean.TRUE.equals(req.removeTarget()) ? " & removed target" : ""));
    }

    @Transactional(readOnly = true)
    public List<RestrictionDto> listActiveRestrictions() {
        return restrictionRepository.findAllActiveWithUser().stream()
                .map(r -> new RestrictionDto(
                        r.getId(),
                        r.getUser().getId(),
                        r.getUser().getFullName(),
                        r.getReason(),
                        r.isActive(),
                        r.getRestrictedAt()))
                .toList();
    }

    @Transactional
    public RestrictionDto restrictUser(RestrictionRequest req, CustomUserDetails admin) {
        User target = userRepository.findById(req.userId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        CommunityRestriction restriction = restrictionRepository.findByUserId(req.userId())
                .orElseGet(() -> {
                    CommunityRestriction cr = new CommunityRestriction();
                    cr.setUser(target);
                    return cr;
                });
        restriction.setActive(true);
        restriction.setReason(req.reason().trim());
        restriction.setRestrictedBy(userRepository.getReferenceById(admin.getId()));
        restriction.setRestrictedAt(Instant.now());
        restriction = restrictionRepository.save(restriction);

        auditLogService.record(admin.getId(), admin.getUsername(), "COMMUNITY_USER_RESTRICTED", "User",
                String.valueOf(target.getId()), "Restricted " + target.getFullName() + ": " + restriction.getReason());

        return new RestrictionDto(restriction.getId(), target.getId(), target.getFullName(),
                restriction.getReason(), restriction.isActive(), restriction.getRestrictedAt());
    }

    @Transactional
    public void unrestrictUser(Long userId, CustomUserDetails admin) {
        restrictionRepository.findByUserIdAndActiveTrue(userId).ifPresent(r -> {
            r.setActive(false);
            restrictionRepository.save(r);
            auditLogService.record(admin.getId(), admin.getUsername(), "COMMUNITY_USER_UNRESTRICTED", "User",
                    String.valueOf(userId), "Lifted community restriction");
        });
    }

    private void assertNotRestricted(Long userId) {
        restrictionRepository.findByUserIdAndActiveTrue(userId).ifPresent(r -> {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Your community posting privileges are restricted: " + r.getReason());
        });
    }

    private void deletePostInternal(CommunityPost post) {
        Long postId = post.getId();
        reportRepository.deleteByReplyPostId(postId);
        reportRepository.deleteByPostId(postId);
        replyUpvoteRepository.deleteByPostId(postId);
        postUpvoteRepository.deleteByPostId(postId);
        bookmarkRepository.deleteByPostId(postId);
        postRepository.delete(post);
    }

    private void deleteReplyInternal(CommunityReply reply) {
        Long replyId = reply.getId();
        CommunityPost post = reply.getPost();
        reportRepository.deleteByReplyId(replyId);
        replyUpvoteRepository.deleteByReplyId(replyId);
        if (replyId.equals(post.getAcceptedReplyId())) {
            post.setAcceptedReplyId(null);
        }
        post.setReplyCount(Math.max(0, post.getReplyCount() - 1));
        post.getReplies().remove(reply);
        replyRepository.delete(reply);
        postRepository.save(post);
    }

    private boolean isAdmin(CustomUserDetails user) {
        return user.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }

    private PostSummaryDto toPostSummaryDto(
            CommunityPost p,
            Long viewerId,
            boolean isAdmin,
            boolean upvotedByMe,
            boolean bookmarkedByMe) {
        boolean mine = p.getAuthor().getId().equals(viewerId);
        String authorDisplay = p.isAnonymous() ? "Anonymous Student" : p.getAuthor().getFullName();
        return new PostSummaryDto(
                p.getId(),
                p.getTitle(),
                p.getContent(),
                p.getSubjectTag(),
                p.getDepartment() != null ? p.getDepartment().getId() : null,
                p.getDepartment() != null ? p.getDepartment().getName() : null,
                authorDisplay,
                p.isAnonymous(),
                mine,
                p.isPinned(),
                p.isSolved(),
                p.getAcceptedReplyId(),
                p.getUpvoteCount(),
                p.getReplyCount(),
                upvotedByMe,
                bookmarkedByMe,
                mine || isAdmin,
                mine || isAdmin,
                p.getCreatedAt(),
                p.getUpdatedAt()
        );
    }

    private ReplyDto toReplyDto(CommunityReply r, Long viewerId, boolean isAdmin, boolean upvotedByMe) {
        boolean mine = r.getAuthor().getId().equals(viewerId);
        String authorDisplay = r.isAnonymous() ? "Anonymous Student" : r.getAuthor().getFullName();
        return new ReplyDto(
                r.getId(),
                r.getPost().getId(),
                authorDisplay,
                r.isAnonymous(),
                mine,
                r.getContent(),
                r.getUpvoteCount(),
                upvotedByMe,
                r.isAccepted(),
                mine || isAdmin,
                r.getCreatedAt()
        );
    }
}
