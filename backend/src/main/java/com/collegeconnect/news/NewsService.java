package com.collegeconnect.news;

import com.collegeconnect.academics.Department;
import com.collegeconnect.academics.DepartmentRepository;
import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.auth.UserRepository;
import com.collegeconnect.common.audit.AuditLogService;
import com.collegeconnect.common.exception.ResourceNotFoundException;
import com.collegeconnect.common.storage.StorageService;
import com.collegeconnect.common.storage.StorageService.StoredFile;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class NewsService {

    public record NewsArticleDto(
            Long id,
            String title,
            NewsCategory category,
            String summary,
            String content,
            String externalUrl,
            Long departmentId,
            String departmentName,
            boolean hasImage,
            String imageFilename,
            Instant scheduledFor,
            boolean published,
            boolean pinned,
            boolean bookmarked,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record NewsRequest(
            @NotBlank @Size(min = 3, max = 200) String title,
            @NotNull NewsCategory category,
            @NotBlank @Size(min = 5, max = 450) String summary,
            @NotBlank @Size(min = 5, max = 5000) String content,
            @Size(max = 500) String externalUrl,
            Long departmentId,
            Instant scheduledFor,
            Boolean pinned,
            Boolean removeImage
    ) {}

    public record ImagePayload(Resource resource, String contentType, String filename) {}

    private final NewsArticleRepository articleRepository;
    private final NewsBookmarkRepository bookmarkRepository;
    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final StorageService storageService;
    private final AuditLogService auditLogService;

    public NewsService(
            NewsArticleRepository articleRepository,
            NewsBookmarkRepository bookmarkRepository,
            DepartmentRepository departmentRepository,
            UserRepository userRepository,
            StorageService storageService,
            AuditLogService auditLogService) {
        this.articleRepository = articleRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.departmentRepository = departmentRepository;
        this.userRepository = userRepository;
        this.storageService = storageService;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<NewsArticleDto> listPublished(
            Long userId,
            NewsCategory category,
            Long departmentId,
            String q,
            boolean bookmarkedOnly) {

        Instant now = Instant.now();
        String searchPattern = (q != null && !q.isBlank()) ? "%" + q.trim().toLowerCase() + "%" : null;
        Set<Long> bookmarkedIds = bookmarkRepository.findByStudentId(userId).stream()
                .map(b -> b.getArticle().getId())
                .collect(Collectors.toSet());

        return articleRepository.searchPublished(now, category, departmentId, searchPattern).stream()
                .filter(a -> !bookmarkedOnly || bookmarkedIds.contains(a.getId()))
                .map(a -> toDto(a, now, bookmarkedIds.contains(a.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<NewsArticleDto> listAllForAdmin(NewsCategory category) {
        Instant now = Instant.now();
        return articleRepository.findAllForAdmin(category).stream()
                .map(a -> toDto(a, now, false))
                .toList();
    }

    @Transactional(readOnly = true)
    public ImagePayload loadImage(Long articleId, boolean isAdmin) {
        NewsArticle article = articleRepository.findById(articleId)
                .orElseThrow(() -> new ResourceNotFoundException("News article not found"));
        if (!isAdmin && !isPublished(article, Instant.now())) {
            throw new ResourceNotFoundException("News article not found");
        }
        if (article.getImageStorageKey() == null) {
            throw new ResourceNotFoundException("Article has no image");
        }
        Resource resource = storageService.loadAsResource(article.getImageStorageKey());
        return new ImagePayload(resource, article.getImageContentType(), article.getImageFilename());
    }

    @Transactional
    public void bookmarkArticle(Long userId, Long articleId) {
        if (bookmarkRepository.findByStudentIdAndArticleId(userId, articleId).isPresent()) {
            return;
        }
        NewsArticle article = articleRepository.findById(articleId)
                .filter(a -> isPublished(a, Instant.now()))
                .orElseThrow(() -> new ResourceNotFoundException("News article not found"));
        NewsBookmark bm = new NewsBookmark();
        bm.setStudent(userRepository.getReferenceById(userId));
        bm.setArticle(article);
        bookmarkRepository.save(bm);
    }

    @Transactional
    public void unbookmarkArticle(Long userId, Long articleId) {
        bookmarkRepository.deleteByStudentIdAndArticleId(userId, articleId);
    }

    @Transactional
    public NewsArticleDto create(NewsRequest req, MultipartFile imageFile, CustomUserDetails admin) {
        NewsArticle article = new NewsArticle();
        applyMetadata(article, req, admin.getId());
        if (imageFile != null && !imageFile.isEmpty()) {
            StoredFile stored = storageService.storeImage(imageFile, "news-images");
            article.setImageStorageKey(stored.storageKey());
            article.setImageContentType(stored.contentType());
            article.setImageFilename(stored.originalFilename());
        }
        article = articleRepository.save(article);

        auditLogService.record(admin.getId(), admin.getUsername(), "NEWS_ARTICLE_CREATED", "NewsArticle",
                String.valueOf(article.getId()), "Published news: " + article.getTitle());
        return toDto(article, Instant.now(), false);
    }

    @Transactional
    public NewsArticleDto update(Long id, NewsRequest req, MultipartFile imageFile, CustomUserDetails admin) {
        NewsArticle article = articleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("News article not found"));
        applyMetadata(article, req, null);

        if (Boolean.TRUE.equals(req.removeImage()) && article.getImageStorageKey() != null) {
            storageService.deleteIfExists(article.getImageStorageKey());
            article.setImageStorageKey(null);
            article.setImageContentType(null);
            article.setImageFilename(null);
        }

        if (imageFile != null && !imageFile.isEmpty()) {
            String oldKey = article.getImageStorageKey();
            StoredFile stored = storageService.storeImage(imageFile, "news-images");
            article.setImageStorageKey(stored.storageKey());
            article.setImageContentType(stored.contentType());
            article.setImageFilename(stored.originalFilename());
            storageService.deleteIfExists(oldKey);
        }

        article = articleRepository.save(article);
        auditLogService.record(admin.getId(), admin.getUsername(), "NEWS_ARTICLE_UPDATED", "NewsArticle",
                String.valueOf(article.getId()), "Updated news: " + article.getTitle());
        return toDto(article, Instant.now(), false);
    }

    @Transactional
    public void delete(Long id, CustomUserDetails admin) {
        NewsArticle article = articleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("News article not found"));
        String title = article.getTitle();
        String imgKey = article.getImageStorageKey();

        bookmarkRepository.deleteByArticleId(id);
        articleRepository.delete(article);
        storageService.deleteIfExists(imgKey);

        auditLogService.record(admin.getId(), admin.getUsername(), "NEWS_ARTICLE_DELETED", "NewsArticle",
                String.valueOf(id), "Deleted news: " + title);
    }

    private void applyMetadata(NewsArticle article, NewsRequest req, Long creatorId) {
        article.setTitle(req.title().trim());
        article.setCategory(req.category());
        article.setSummary(req.summary().trim());
        article.setContent(req.content().trim());
        article.setExternalUrl(req.externalUrl() != null && !req.externalUrl().isBlank() ? req.externalUrl().trim() : null);
        article.setScheduledFor(req.scheduledFor());
        article.setPinned(Boolean.TRUE.equals(req.pinned()));

        if (req.departmentId() != null) {
            Department dept = departmentRepository.findById(req.departmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Department not found"));
            article.setDepartment(dept);
        } else {
            article.setDepartment(null);
        }

        if (creatorId != null) {
            article.setCreatedBy(userRepository.getReferenceById(creatorId));
        }
    }

    private boolean isPublished(NewsArticle a, Instant now) {
        return a.getScheduledFor() == null || !a.getScheduledFor().isAfter(now);
    }

    private NewsArticleDto toDto(NewsArticle a, Instant now, boolean bookmarked) {
        return new NewsArticleDto(
                a.getId(),
                a.getTitle(),
                a.getCategory(),
                a.getSummary(),
                a.getContent(),
                a.getExternalUrl(),
                a.getDepartment() != null ? a.getDepartment().getId() : null,
                a.getDepartment() != null ? a.getDepartment().getName() : null,
                a.getImageStorageKey() != null,
                a.getImageFilename(),
                a.getScheduledFor(),
                isPublished(a, now),
                a.isPinned(),
                bookmarked,
                a.getCreatedAt(),
                a.getUpdatedAt()
        );
    }
}
