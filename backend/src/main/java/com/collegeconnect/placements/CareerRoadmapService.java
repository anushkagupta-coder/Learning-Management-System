package com.collegeconnect.placements;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.auth.User;
import com.collegeconnect.auth.UserRepository;
import com.collegeconnect.common.audit.AuditLogService;
import com.collegeconnect.common.exception.ApiException;
import com.collegeconnect.common.exception.ResourceNotFoundException;
import com.collegeconnect.gamification.GamificationService;
import com.collegeconnect.gamification.LearningActivityType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CareerRoadmapService {

    public record RoadmapSkillDto(
            Long id,
            Long levelId,
            Integer skillOrder,
            String title,
            String description,
            String videoUrl,
            String docsUrl,
            String practicalAssignment,
            Integer xpReward,
            boolean completed,
            Instant completedAt,
            String submissionNote
    ) {}

    public record RoadmapLevelDto(
            Long id,
            Long careerPathId,
            Integer levelOrder,
            String title,
            String description,
            String milestoneBadgeTitle,
            Integer requiredSkillsCount,
            int effectiveRequiredCount,
            int completedSkillsCount,
            int totalSkillsCount,
            boolean unlocked,
            boolean completed,
            List<RoadmapSkillDto> skills
    ) {}

    public record CareerPathDto(
            Long id,
            String title,
            String jobRole,
            String description,
            String accentTheme,
            boolean published,
            boolean enrolled,
            Instant enrolledAt,
            int totalLevels,
            int completedLevels,
            int totalSkills,
            int completedSkills,
            int progressPercent,
            List<RoadmapLevelDto> levels
    ) {}

    public record CareerPathRequest(
            @NotBlank @Size(min = 3, max = 140) String title,
            @NotBlank @Size(min = 2, max = 120) String jobRole,
            @NotBlank @Size(min = 5, max = 800) String description,
            @Size(max = 40) String accentTheme,
            Boolean published
    ) {}

    public record RoadmapLevelRequest(
            @NotBlank @Size(min = 2, max = 140) String title,
            @Size(max = 500) String description,
            @Size(max = 120) String milestoneBadgeTitle,
            @Min(1) @Max(100) Integer requiredSkillsCount,
            @Min(1) Integer levelOrder
    ) {}

    public record ReorderLevelsRequest(
            @NotEmpty List<Long> levelIds
    ) {}

    public record RoadmapSkillRequest(
            @NotBlank @Size(min = 2, max = 140) String title,
            @Size(max = 600) String description,
            @Size(max = 500) String videoUrl,
            @Size(max = 500) String docsUrl,
            @Size(max = 500) String practicalAssignment,
            @Min(5) @Max(500) Integer xpReward,
            @Min(1) Integer skillOrder
    ) {}

    public record CompleteSkillRequest(
            @Size(max = 400) String submissionNote
    ) {}

    private final CareerPathRepository pathRepository;
    private final RoadmapLevelRepository levelRepository;
    private final RoadmapSkillRepository skillRepository;
    private final StudentPathEnrollmentRepository enrollmentRepository;
    private final StudentSkillCompletionRepository completionRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;
    private final GamificationService gamificationService;

    public CareerRoadmapService(
            CareerPathRepository pathRepository,
            RoadmapLevelRepository levelRepository,
            RoadmapSkillRepository skillRepository,
            StudentPathEnrollmentRepository enrollmentRepository,
            StudentSkillCompletionRepository completionRepository,
            UserRepository userRepository,
            AuditLogService auditLogService,
            GamificationService gamificationService) {
        this.pathRepository = pathRepository;
        this.levelRepository = levelRepository;
        this.skillRepository = skillRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.completionRepository = completionRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
        this.gamificationService = gamificationService;
    }

    // --- Student / Shared Views ---

    @Transactional(readOnly = true)
    public List<CareerPathDto> listPathsForStudent(Long userId) {
        List<CareerPath> paths = pathRepository.findByPublishedTrueOrderByIdAsc();
        Map<Long, StudentPathEnrollment> enrollments = enrollmentRepository.findByStudentId(userId).stream()
                .collect(Collectors.toMap(e -> e.getCareerPath().getId(), e -> e));
        Map<Long, StudentSkillCompletion> completions = completionRepository.findAllByStudentId(userId).stream()
                .collect(Collectors.toMap(c -> c.getSkill().getId(), c -> c));

        return paths.stream()
                .map(path -> buildPathDto(path, enrollments.get(path.getId()), completions))
                .toList();
    }

    @Transactional(readOnly = true)
    public CareerPathDto getPathDetailForStudent(Long userId, Long pathId) {
        CareerPath path = pathRepository.findById(pathId)
                .filter(CareerPath::isPublished)
                .orElseThrow(() -> new ResourceNotFoundException("Career roadmap not found"));
        StudentPathEnrollment enrollment = enrollmentRepository.findByStudentIdAndCareerPathId(userId, pathId).orElse(null);
        Map<Long, StudentSkillCompletion> completions = completionRepository
                .findByStudentIdAndCareerPathId(userId, pathId).stream()
                .collect(Collectors.toMap(c -> c.getSkill().getId(), c -> c));
        return buildPathDto(path, enrollment, completions);
    }

    @Transactional
    public CareerPathDto enrollStudent(Long userId, Long pathId) {
        CareerPath path = pathRepository.findById(pathId)
                .filter(CareerPath::isPublished)
                .orElseThrow(() -> new ResourceNotFoundException("Career roadmap not found"));
        if (!enrollmentRepository.existsByStudentIdAndCareerPathId(userId, pathId)) {
            User student = userRepository.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("User not found"));
            StudentPathEnrollment enrollment = new StudentPathEnrollment();
            enrollment.setStudent(student);
            enrollment.setCareerPath(path);
            enrollmentRepository.save(enrollment);
        }
        return getPathDetailForStudent(userId, pathId);
    }

    @Transactional
    public CareerPathDto completeSkill(Long userId, Long skillId, CompleteSkillRequest req) {
        RoadmapSkill skill = skillRepository.findById(skillId)
                .orElseThrow(() -> new ResourceNotFoundException("Roadmap skill not found"));
        RoadmapLevel targetLevel = skill.getLevel();
        CareerPath path = targetLevel.getCareerPath();
        if (!path.isPublished()) {
            throw new ResourceNotFoundException("Career roadmap not found");
        }

        // Ensure enrolled
        if (!enrollmentRepository.existsByStudentIdAndCareerPathId(userId, path.getId())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enroll in this career roadmap before completing skills.");
        }

        // Check level unlock rule
        CareerPathDto currentState = getPathDetailForStudent(userId, path.getId());
        boolean unlocked = currentState.levels().stream()
                .filter(l -> l.id().equals(targetLevel.getId()))
                .findFirst()
                .map(RoadmapLevelDto::unlocked)
                .orElse(false);
        if (!unlocked) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "This level is locked. Complete the previous level requirements first.");
        }

        User student = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        StudentSkillCompletion completion = completionRepository.findByStudentIdAndSkillId(userId, skillId)
                .orElseGet(() -> {
                    StudentSkillCompletion sc = new StudentSkillCompletion();
                    sc.setStudent(student);
                    sc.setSkill(skill);
                    return sc;
                });
        if (req != null && req.submissionNote() != null && !req.submissionNote().isBlank()) {
            completion.setSubmissionNote(req.submissionNote().trim());
        }
        completionRepository.save(completion);

        gamificationService.recordSystemActivityIfStudent(
                userId,
                LearningActivityType.ROADMAP_SKILL,
                path.getTitle() + " • " + skill.getTitle(),
                "ROADMAP_SKILL_" + skill.getId());

        return getPathDetailForStudent(userId, path.getId());
    }

    @Transactional
    public CareerPathDto uncompleteSkill(Long userId, Long skillId) {
        RoadmapSkill skill = skillRepository.findById(skillId)
                .orElseThrow(() -> new ResourceNotFoundException("Roadmap skill not found"));
        Long pathId = skill.getLevel().getCareerPath().getId();
        completionRepository.findByStudentIdAndSkillId(userId, skillId)
                .ifPresent(completionRepository::delete);
        return getPathDetailForStudent(userId, pathId);
    }

    // --- Admin CRUD ---

    @Transactional(readOnly = true)
    public List<CareerPathDto> listAllPathsForAdmin() {
        return pathRepository.findAllByOrderByIdAsc().stream()
                .map(path -> buildPathDto(path, null, Map.of()))
                .toList();
    }

    @Transactional
    public CareerPathDto createPath(CareerPathRequest req, CustomUserDetails admin) {
        CareerPath path = new CareerPath();
        applyPath(path, req);
        path = pathRepository.save(path);

        auditLogService.record(admin.getId(), admin.getUsername(), "CAREER_PATH_CREATED", "CareerPath",
                String.valueOf(path.getId()), "Created career path: " + path.getTitle());
        return buildPathDto(path, null, Map.of());
    }

    @Transactional
    public CareerPathDto updatePath(Long pathId, CareerPathRequest req, CustomUserDetails admin) {
        CareerPath path = pathRepository.findById(pathId)
                .orElseThrow(() -> new ResourceNotFoundException("Career path not found"));
        applyPath(path, req);
        path = pathRepository.save(path);

        auditLogService.record(admin.getId(), admin.getUsername(), "CAREER_PATH_UPDATED", "CareerPath",
                String.valueOf(path.getId()), "Updated career path: " + path.getTitle());
        return buildPathDto(path, null, Map.of());
    }

    @Transactional
    public void deletePath(Long pathId, CustomUserDetails admin) {
        CareerPath path = pathRepository.findById(pathId)
                .orElseThrow(() -> new ResourceNotFoundException("Career path not found"));
        String title = path.getTitle();
        List<Long> skillIds = path.getLevels().stream()
                .flatMap(l -> l.getSkills().stream())
                .map(RoadmapSkill::getId)
                .toList();
        if (!skillIds.isEmpty()) {
            completionRepository.deleteBySkillIdIn(skillIds);
        }
        enrollmentRepository.deleteByCareerPathId(pathId);
        pathRepository.delete(path);

        auditLogService.record(admin.getId(), admin.getUsername(), "CAREER_PATH_DELETED", "CareerPath",
                String.valueOf(pathId), "Deleted career path: " + title);
    }

    @Transactional
    public CareerPathDto addLevel(Long pathId, RoadmapLevelRequest req, CustomUserDetails admin) {
        CareerPath path = pathRepository.findById(pathId)
                .orElseThrow(() -> new ResourceNotFoundException("Career path not found"));
        int nextOrder = path.getLevels().stream()
                .mapToInt(RoadmapLevel::getLevelOrder)
                .max()
                .orElse(0) + 1;

        RoadmapLevel level = new RoadmapLevel();
        level.setCareerPath(path);
        level.setTitle(req.title().trim());
        level.setDescription(trimOrNull(req.description()));
        level.setMilestoneBadgeTitle(trimOrNull(req.milestoneBadgeTitle()));
        level.setRequiredSkillsCount(req.requiredSkillsCount());
        level.setLevelOrder(req.levelOrder() != null ? req.levelOrder() : nextOrder);
        path.getLevels().add(level);
        path = pathRepository.save(path);

        auditLogService.record(admin.getId(), admin.getUsername(), "ROADMAP_LEVEL_CREATED", "RoadmapLevel",
                String.valueOf(pathId), "Added level '" + level.getTitle() + "' to path " + path.getTitle());
        return buildPathDto(path, null, Map.of());
    }

    @Transactional
    public CareerPathDto updateLevel(Long levelId, RoadmapLevelRequest req, CustomUserDetails admin) {
        RoadmapLevel level = levelRepository.findById(levelId)
                .orElseThrow(() -> new ResourceNotFoundException("Roadmap level not found"));
        level.setTitle(req.title().trim());
        level.setDescription(trimOrNull(req.description()));
        level.setMilestoneBadgeTitle(trimOrNull(req.milestoneBadgeTitle()));
        level.setRequiredSkillsCount(req.requiredSkillsCount());
        if (req.levelOrder() != null) {
            level.setLevelOrder(req.levelOrder());
        }
        levelRepository.save(level);

        auditLogService.record(admin.getId(), admin.getUsername(), "ROADMAP_LEVEL_UPDATED", "RoadmapLevel",
                String.valueOf(levelId), "Updated roadmap level '" + level.getTitle() + "'");
        CareerPath path = pathRepository.findById(level.getCareerPath().getId()).orElseThrow();
        return buildPathDto(path, null, Map.of());
    }

    @Transactional
    public CareerPathDto reorderLevels(Long pathId, ReorderLevelsRequest req, CustomUserDetails admin) {
        CareerPath path = pathRepository.findById(pathId)
                .orElseThrow(() -> new ResourceNotFoundException("Career path not found"));
        List<RoadmapLevel> existing = levelRepository.findByCareerPathIdOrderByLevelOrderAscIdAsc(pathId);
        Set<Long> existingIds = existing.stream().map(RoadmapLevel::getId).collect(Collectors.toSet());
        Set<Long> requestedIds = new HashSet<>(req.levelIds());

        if (existing.size() != req.levelIds().size() || !existingIds.equals(requestedIds)) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Reorder list must contain every level ID belonging to this career path.");
        }

        Map<Long, RoadmapLevel> byId = existing.stream().collect(Collectors.toMap(RoadmapLevel::getId, l -> l));
        int order = 1;
        for (Long id : req.levelIds()) {
            byId.get(id).setLevelOrder(order++);
        }
        levelRepository.saveAll(existing);

        auditLogService.record(admin.getId(), admin.getUsername(), "ROADMAP_LEVELS_REORDERED", "CareerPath",
                String.valueOf(pathId), "Reordered " + existing.size() + " levels for " + path.getTitle());
        CareerPath refreshed = pathRepository.findById(pathId).orElseThrow();
        return buildPathDto(refreshed, null, Map.of());
    }

    @Transactional
    public CareerPathDto deleteLevel(Long levelId, CustomUserDetails admin) {
        RoadmapLevel level = levelRepository.findById(levelId)
                .orElseThrow(() -> new ResourceNotFoundException("Roadmap level not found"));
        CareerPath path = level.getCareerPath();
        String title = level.getTitle();
        List<Long> skillIds = level.getSkills().stream().map(RoadmapSkill::getId).toList();
        if (!skillIds.isEmpty()) {
            completionRepository.deleteBySkillIdIn(skillIds);
        }
        path.getLevels().remove(level);
        levelRepository.delete(level);

        List<RoadmapLevel> remaining = levelRepository.findByCareerPathIdOrderByLevelOrderAscIdAsc(path.getId());
        int order = 1;
        for (RoadmapLevel rem : remaining) {
            rem.setLevelOrder(order++);
        }
        levelRepository.saveAll(remaining);

        auditLogService.record(admin.getId(), admin.getUsername(), "ROADMAP_LEVEL_DELETED", "RoadmapLevel",
                String.valueOf(levelId), "Deleted roadmap level '" + title + "'");
        CareerPath refreshed = pathRepository.findById(path.getId()).orElseThrow();
        return buildPathDto(refreshed, null, Map.of());
    }

    @Transactional
    public CareerPathDto addSkill(Long levelId, RoadmapSkillRequest req, CustomUserDetails admin) {
        RoadmapLevel level = levelRepository.findById(levelId)
                .orElseThrow(() -> new ResourceNotFoundException("Roadmap level not found"));
        int nextOrder = level.getSkills().stream()
                .mapToInt(RoadmapSkill::getSkillOrder)
                .max()
                .orElse(0) + 1;

        RoadmapSkill skill = new RoadmapSkill();
        skill.setLevel(level);
        applySkill(skill, req, nextOrder);
        level.getSkills().add(skill);
        levelRepository.save(level);

        auditLogService.record(admin.getId(), admin.getUsername(), "ROADMAP_SKILL_CREATED", "RoadmapSkill",
                String.valueOf(levelId), "Added skill '" + skill.getTitle() + "' to level " + level.getTitle());
        CareerPath refreshed = pathRepository.findById(level.getCareerPath().getId()).orElseThrow();
        return buildPathDto(refreshed, null, Map.of());
    }

    @Transactional
    public CareerPathDto updateSkill(Long skillId, RoadmapSkillRequest req, CustomUserDetails admin) {
        RoadmapSkill skill = skillRepository.findById(skillId)
                .orElseThrow(() -> new ResourceNotFoundException("Roadmap skill not found"));
        applySkill(skill, req, skill.getSkillOrder());
        skillRepository.save(skill);

        auditLogService.record(admin.getId(), admin.getUsername(), "ROADMAP_SKILL_UPDATED", "RoadmapSkill",
                String.valueOf(skillId), "Updated skill '" + skill.getTitle() + "'");
        CareerPath refreshed = pathRepository.findById(skill.getLevel().getCareerPath().getId()).orElseThrow();
        return buildPathDto(refreshed, null, Map.of());
    }

    @Transactional
    public CareerPathDto deleteSkill(Long skillId, CustomUserDetails admin) {
        RoadmapSkill skill = skillRepository.findById(skillId)
                .orElseThrow(() -> new ResourceNotFoundException("Roadmap skill not found"));
        RoadmapLevel level = skill.getLevel();
        Long pathId = level.getCareerPath().getId();
        String title = skill.getTitle();

        completionRepository.deleteBySkillId(skillId);
        level.getSkills().remove(skill);
        skillRepository.delete(skill);

        auditLogService.record(admin.getId(), admin.getUsername(), "ROADMAP_SKILL_DELETED", "RoadmapSkill",
                String.valueOf(skillId), "Deleted skill '" + title + "'");
        CareerPath refreshed = pathRepository.findById(pathId).orElseThrow();
        return buildPathDto(refreshed, null, Map.of());
    }

    // --- Helpers ---

    private void applyPath(CareerPath path, CareerPathRequest req) {
        path.setTitle(req.title().trim());
        path.setJobRole(req.jobRole().trim());
        path.setDescription(req.description().trim());
        path.setAccentTheme(req.accentTheme() != null && !req.accentTheme().isBlank()
                ? req.accentTheme().trim().toLowerCase()
                : "emerald");
        path.setPublished(req.published() == null || req.published());
    }

    private void applySkill(RoadmapSkill skill, RoadmapSkillRequest req, int defaultOrder) {
        skill.setTitle(req.title().trim());
        skill.setDescription(trimOrNull(req.description()));
        skill.setVideoUrl(trimOrNull(req.videoUrl()));
        skill.setDocsUrl(trimOrNull(req.docsUrl()));
        skill.setPracticalAssignment(trimOrNull(req.practicalAssignment()));
        skill.setXpReward(req.xpReward() != null ? req.xpReward() : 30);
        skill.setSkillOrder(req.skillOrder() != null ? req.skillOrder() : defaultOrder);
    }

    private String trimOrNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }

    private CareerPathDto buildPathDto(
            CareerPath path,
            StudentPathEnrollment enrollment,
            Map<Long, StudentSkillCompletion> completions) {
        List<RoadmapLevel> sortedLevels = path.getLevels().stream()
                .sorted(Comparator.comparingInt(RoadmapLevel::getLevelOrder).thenComparingLong(RoadmapLevel::getId))
                .toList();

        List<RoadmapLevelDto> levelDtos = new ArrayList<>();
        boolean enrolled = enrollment != null;
        boolean previousLevelSatisfied = enrolled;
        int totalSkills = 0;
        int totalCompletedSkills = 0;
        int completedLevelsCount = 0;

        for (int idx = 0; idx < sortedLevels.size(); idx++) {
            RoadmapLevel level = sortedLevels.get(idx);
            boolean levelUnlocked = enrolled && (idx == 0 || previousLevelSatisfied);

            List<RoadmapSkill> sortedSkills = level.getSkills().stream()
                    .sorted(Comparator.comparingInt(RoadmapSkill::getSkillOrder).thenComparingLong(RoadmapSkill::getId))
                    .toList();

            List<RoadmapSkillDto> skillDtos = new ArrayList<>();
            int levelCompletedCount = 0;

            for (RoadmapSkill skill : sortedSkills) {
                StudentSkillCompletion comp = completions.get(skill.getId());
                boolean isDone = comp != null;
                if (isDone) {
                    levelCompletedCount++;
                }
                skillDtos.add(new RoadmapSkillDto(
                        skill.getId(),
                        level.getId(),
                        skill.getSkillOrder(),
                        skill.getTitle(),
                        skill.getDescription(),
                        skill.getVideoUrl(),
                        skill.getDocsUrl(),
                        skill.getPracticalAssignment(),
                        skill.getXpReward(),
                        isDone,
                        comp != null ? comp.getCompletedAt() : null,
                        comp != null ? comp.getSubmissionNote() : null
                ));
            }

            int totalInLevel = sortedSkills.size();
            int effectiveReq = level.getRequiredSkillsCount() != null
                    ? Math.min(level.getRequiredSkillsCount(), totalInLevel)
                    : totalInLevel;

            boolean levelCompleted = totalInLevel > 0
                    ? levelCompletedCount >= effectiveReq
                    : enrolled && levelUnlocked;

            if (totalInLevel > 0 && levelCompleted) {
                completedLevelsCount++;
            }

            totalSkills += totalInLevel;
            totalCompletedSkills += levelCompletedCount;

            levelDtos.add(new RoadmapLevelDto(
                    level.getId(),
                    path.getId(),
                    level.getLevelOrder(),
                    level.getTitle(),
                    level.getDescription(),
                    level.getMilestoneBadgeTitle(),
                    level.getRequiredSkillsCount(),
                    effectiveReq,
                    levelCompletedCount,
                    totalInLevel,
                    levelUnlocked,
                    levelCompleted,
                    skillDtos
            ));

            previousLevelSatisfied = levelUnlocked && (totalInLevel == 0 || levelCompletedCount >= effectiveReq);
        }

        int progressPct = totalSkills == 0 ? 0 : (int) Math.round((totalCompletedSkills * 100.0) / totalSkills);

        return new CareerPathDto(
                path.getId(),
                path.getTitle(),
                path.getJobRole(),
                path.getDescription(),
                path.getAccentTheme(),
                path.isPublished(),
                enrolled,
                enrollment != null ? enrollment.getEnrolledAt() : null,
                sortedLevels.size(),
                completedLevelsCount,
                totalSkills,
                totalCompletedSkills,
                progressPct,
                levelDtos
        );
    }
}
