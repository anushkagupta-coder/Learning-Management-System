package com.collegeconnect.placements;

import com.collegeconnect.academics.Department;
import com.collegeconnect.academics.DepartmentRepository;
import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.auth.User;
import com.collegeconnect.auth.UserRepository;
import com.collegeconnect.common.audit.AuditLogService;
import com.collegeconnect.common.exception.ResourceNotFoundException;
import com.collegeconnect.gamification.GamificationService;
import com.collegeconnect.gamification.LearningActivityType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PlacementHubService {

    public record PlacementNewsDto(
            Long id,
            String title,
            String companyName,
            PlacementNewsType newsType,
            String summary,
            String content,
            String eligibilityCriteria,
            String packageOrStipend,
            String location,
            LocalDate applicationDeadline,
            String externalUrl,
            Long departmentId,
            String departmentName,
            boolean pinned,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record PlacementNewsRequest(
            @NotBlank @Size(min = 3, max = 180) String title,
            @NotBlank @Size(min = 2, max = 120) String companyName,
            @NotNull PlacementNewsType newsType,
            @NotBlank @Size(min = 5, max = 400) String summary,
            @NotBlank @Size(min = 10, max = 4000) String content,
            @Size(max = 500) String eligibilityCriteria,
            @Size(max = 120) String packageOrStipend,
            @Size(max = 120) String location,
            LocalDate applicationDeadline,
            @Size(max = 500) String externalUrl,
            Long departmentId,
            Boolean pinned
    ) {}

    public record PlacementResourceDto(
            Long id,
            String title,
            PlacementResourceCategory category,
            ResourceDifficulty difficulty,
            String description,
            String resourceUrl,
            String contentNotes,
            Integer estimatedMinutes,
            boolean bookmarked,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record PlacementResourceRequest(
            @NotBlank @Size(min = 3, max = 160) String title,
            @NotNull PlacementResourceCategory category,
            @NotNull ResourceDifficulty difficulty,
            @NotBlank @Size(min = 5, max = 600) String description,
            @Size(max = 500) String resourceUrl,
            @Size(max = 4000) String contentNotes,
            @Min(5) @Max(600) Integer estimatedMinutes
    ) {}

    private final PlacementNewsRepository newsRepository;
    private final PlacementResourceRepository resourceRepository;
    private final PlacementResourceBookmarkRepository bookmarkRepository;
    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;
    private final GamificationService gamificationService;

    public PlacementHubService(
            PlacementNewsRepository newsRepository,
            PlacementResourceRepository resourceRepository,
            PlacementResourceBookmarkRepository bookmarkRepository,
            DepartmentRepository departmentRepository,
            UserRepository userRepository,
            AuditLogService auditLogService,
            GamificationService gamificationService) {
        this.newsRepository = newsRepository;
        this.resourceRepository = resourceRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.departmentRepository = departmentRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
        this.gamificationService = gamificationService;
    }

    // --- Placement News ---

    @Transactional(readOnly = true)
    public List<PlacementNewsDto> listNews(PlacementNewsType newsType, Long departmentId, String q) {
        String searchPattern = (q != null && !q.isBlank()) ? "%" + q.trim().toLowerCase() + "%" : null;
        return newsRepository.searchNews(newsType, departmentId, searchPattern).stream()
                .map(this::toNewsDto)
                .toList();
    }

    @Transactional
    public PlacementNewsDto createNews(PlacementNewsRequest req, CustomUserDetails admin) {
        PlacementNews news = new PlacementNews();
        applyNews(news, req, admin.getId());
        news = newsRepository.save(news);

        auditLogService.record(admin.getId(), admin.getUsername(), "PLACEMENT_NEWS_CREATED", "PlacementNews",
                String.valueOf(news.getId()), "Published placement news: " + news.getTitle());
        return toNewsDto(news);
    }

    @Transactional
    public PlacementNewsDto updateNews(Long id, PlacementNewsRequest req, CustomUserDetails admin) {
        PlacementNews news = newsRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Placement news item not found"));
        applyNews(news, req, null);
        news = newsRepository.save(news);

        auditLogService.record(admin.getId(), admin.getUsername(), "PLACEMENT_NEWS_UPDATED", "PlacementNews",
                String.valueOf(news.getId()), "Updated placement news: " + news.getTitle());
        return toNewsDto(news);
    }

    @Transactional
    public void deleteNews(Long id, CustomUserDetails admin) {
        PlacementNews news = newsRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Placement news item not found"));
        String title = news.getTitle();
        newsRepository.delete(news);

        auditLogService.record(admin.getId(), admin.getUsername(), "PLACEMENT_NEWS_DELETED", "PlacementNews",
                String.valueOf(id), "Deleted placement news: " + title);
    }

    // --- Placement Resources ---

    @Transactional(readOnly = true)
    public List<PlacementResourceDto> listResources(
            Long userId,
            PlacementResourceCategory category,
            ResourceDifficulty difficulty,
            String q,
            boolean bookmarkedOnly) {
        String searchPattern = (q != null && !q.isBlank()) ? "%" + q.trim().toLowerCase() + "%" : null;
        Set<Long> bookmarkedIds = bookmarkRepository.findByStudentId(userId).stream()
                .map(b -> b.getResource().getId())
                .collect(Collectors.toSet());

        return resourceRepository.searchResources(category, difficulty, searchPattern).stream()
                .filter(r -> !bookmarkedOnly || bookmarkedIds.contains(r.getId()))
                .map(r -> toResourceDto(r, bookmarkedIds.contains(r.getId())))
                .toList();
    }

    @Transactional
    public void bookmarkResource(Long userId, Long resourceId) {
        if (bookmarkRepository.findByStudentIdAndResourceId(userId, resourceId).isPresent()) {
            return;
        }
        User student = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        PlacementResource resource = resourceRepository.findById(resourceId)
                .orElseThrow(() -> new ResourceNotFoundException("Placement resource not found"));
        PlacementResourceBookmark bm = new PlacementResourceBookmark();
        bm.setStudent(student);
        bm.setResource(resource);
        bookmarkRepository.save(bm);
    }

    @Transactional
    public void unbookmarkResource(Long userId, Long resourceId) {
        bookmarkRepository.deleteByStudentIdAndResourceId(userId, resourceId);
    }

    @Transactional
    public void markResourceStudied(Long userId, Long resourceId) {
        PlacementResource resource = resourceRepository.findById(resourceId)
                .orElseThrow(() -> new ResourceNotFoundException("Placement resource not found"));
        gamificationService.recordSystemActivityIfStudent(
                userId,
                LearningActivityType.TOPIC_REVISION,
                "Placement Prep: " + resource.getTitle(),
                "PLACEMENT_RES_" + resource.getId());
    }

    @Transactional
    public PlacementResourceDto createResource(PlacementResourceRequest req, CustomUserDetails admin) {
        PlacementResource res = new PlacementResource();
        applyResource(res, req, admin.getId());
        res = resourceRepository.save(res);

        auditLogService.record(admin.getId(), admin.getUsername(), "PLACEMENT_RESOURCE_CREATED", "PlacementResource",
                String.valueOf(res.getId()), "Created placement resource: " + res.getTitle());
        return toResourceDto(res, false);
    }

    @Transactional
    public PlacementResourceDto updateResource(Long id, PlacementResourceRequest req, CustomUserDetails admin) {
        PlacementResource res = resourceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Placement resource not found"));
        applyResource(res, req, null);
        res = resourceRepository.save(res);

        auditLogService.record(admin.getId(), admin.getUsername(), "PLACEMENT_RESOURCE_UPDATED", "PlacementResource",
                String.valueOf(res.getId()), "Updated placement resource: " + res.getTitle());
        return toResourceDto(res, false);
    }

    @Transactional
    public void deleteResource(Long id, CustomUserDetails admin) {
        PlacementResource res = resourceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Placement resource not found"));
        String title = res.getTitle();
        bookmarkRepository.deleteByResourceId(id);
        resourceRepository.delete(res);

        auditLogService.record(admin.getId(), admin.getUsername(), "PLACEMENT_RESOURCE_DELETED", "PlacementResource",
                String.valueOf(id), "Deleted placement resource: " + title);
    }

    private void applyNews(PlacementNews news, PlacementNewsRequest req, Long creatorId) {
        news.setTitle(req.title().trim());
        news.setCompanyName(req.companyName().trim());
        news.setNewsType(req.newsType());
        news.setSummary(req.summary().trim());
        news.setContent(req.content().trim());
        news.setEligibilityCriteria(trimOrNull(req.eligibilityCriteria()));
        news.setPackageOrStipend(trimOrNull(req.packageOrStipend()));
        news.setLocation(trimOrNull(req.location()));
        news.setApplicationDeadline(req.applicationDeadline());
        news.setExternalUrl(trimOrNull(req.externalUrl()));
        news.setPinned(Boolean.TRUE.equals(req.pinned()));

        if (req.departmentId() != null) {
            Department dept = departmentRepository.findById(req.departmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Department not found"));
            news.setDepartment(dept);
        } else {
            news.setDepartment(null);
        }

        if (creatorId != null) {
            news.setCreatedBy(userRepository.getReferenceById(creatorId));
        }
    }

    private void applyResource(PlacementResource res, PlacementResourceRequest req, Long creatorId) {
        res.setTitle(req.title().trim());
        res.setCategory(req.category());
        res.setDifficulty(req.difficulty());
        res.setDescription(req.description().trim());
        res.setResourceUrl(trimOrNull(req.resourceUrl()));
        res.setContentNotes(trimOrNull(req.contentNotes()));
        res.setEstimatedMinutes(req.estimatedMinutes());
        if (creatorId != null) {
            res.setCreatedBy(userRepository.getReferenceById(creatorId));
        }
    }

    private String trimOrNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }

    private PlacementNewsDto toNewsDto(PlacementNews n) {
        return new PlacementNewsDto(
                n.getId(),
                n.getTitle(),
                n.getCompanyName(),
                n.getNewsType(),
                n.getSummary(),
                n.getContent(),
                n.getEligibilityCriteria(),
                n.getPackageOrStipend(),
                n.getLocation(),
                n.getApplicationDeadline(),
                n.getExternalUrl(),
                n.getDepartment() != null ? n.getDepartment().getId() : null,
                n.getDepartment() != null ? n.getDepartment().getName() : null,
                n.isPinned(),
                n.getCreatedAt(),
                n.getUpdatedAt()
        );
    }

    private PlacementResourceDto toResourceDto(PlacementResource r, boolean bookmarked) {
        return new PlacementResourceDto(
                r.getId(),
                r.getTitle(),
                r.getCategory(),
                r.getDifficulty(),
                r.getDescription(),
                r.getResourceUrl(),
                r.getContentNotes(),
                r.getEstimatedMinutes(),
                bookmarked,
                r.getCreatedAt(),
                r.getUpdatedAt()
        );
    }
}
