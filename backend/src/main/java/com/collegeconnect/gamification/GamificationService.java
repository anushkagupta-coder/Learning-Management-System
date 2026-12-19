package com.collegeconnect.gamification;

import com.collegeconnect.auth.CustomUserDetails;
import com.collegeconnect.auth.StudentProfileRepository;
import com.collegeconnect.auth.User;
import com.collegeconnect.auth.UserRepository;
import com.collegeconnect.common.audit.AuditLogService;
import com.collegeconnect.common.exception.ApiException;
import com.collegeconnect.common.exception.ResourceNotFoundException;
import com.collegeconnect.common.storage.StorageService;
import com.collegeconnect.common.storage.StorageService.StoredFile;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class GamificationService {

    private static final int XP_PER_LEVEL = 100;

    public record DailyCalendarCellDto(LocalDate date, int activityCount, int xpEarned) {}

    public record ActivityDto(
            Long id,
            LocalDate activityDate,
            LearningActivityType activityType,
            String title,
            Integer xpEarned,
            Integer durationMinutes,
            String notes,
            Instant createdAt
    ) {}

    public record AchievementDto(
            Long id,
            String code,
            String title,
            String description,
            AchievementCriteriaType criteriaType,
            Integer thresholdValue,
            Integer xpReward,
            String badgeIcon,
            boolean hasBadgeImage,
            boolean active,
            boolean unlocked,
            Instant unlockedAt
    ) {}

    public record BadgeImagePayload(Resource resource, String contentType, String filename) {}

    public record GamificationSummaryDto(
            int currentStreakDays,
            int longestStreakDays,
            LocalDate lastActivityDate,
            int dailyGoalActivities,
            int dailyGoalXp,
            int todayActivitiesCount,
            int todayXpEarned,
            boolean dailyGoalCompleted,
            int totalActiveDays,
            int totalActivitiesCompleted,
            int totalXp,
            int currentLevel,
            int xpIntoLevel,
            int xpForNextLevel,
            List<DailyCalendarCellDto> streakCalendar,
            List<DailyCalendarCellDto> weeklyProgress,
            List<ActivityDto> recentActivities,
            List<AchievementDto> achievements
    ) {}

    public record LogActivityRequest(
            @NotNull LearningActivityType activityType,
            @NotBlank @Size(min = 3, max = 180) String title,
            @Min(1) @Max(600) Integer durationMinutes,
            @Size(max = 500) String notes
    ) {}

    public record LogActivityResult(
            ActivityDto activity,
            int currentStreakDays,
            int totalXp,
            int currentLevel,
            List<AchievementDto> newlyUnlocked
    ) {}

    public record UpdateDailyGoalRequest(
            @NotNull @Min(1) @Max(20) Integer dailyGoalActivities,
            @NotNull @Min(10) @Max(500) Integer dailyGoalXp
    ) {}

    public record AchievementRequest(
            @NotBlank @Size(min = 2, max = 40) String code,
            @NotBlank @Size(min = 3, max = 120) String title,
            @NotBlank @Size(min = 5, max = 400) String description,
            @NotNull AchievementCriteriaType criteriaType,
            @NotNull @Min(1) @Max(100000) Integer thresholdValue,
            @NotNull @Min(0) @Max(5000) Integer xpReward,
            @Size(max = 40) String badgeIcon,
            Boolean active
    ) {}

    private final StudentStreakRepository streakRepository;
    private final DailyLearningActivityRepository activityRepository;
    private final StudentXpRepository xpRepository;
    private final AchievementRepository achievementRepository;
    private final StudentAchievementRepository studentAchievementRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;
    private final StorageService storageService;

    public GamificationService(
            StudentStreakRepository streakRepository,
            DailyLearningActivityRepository activityRepository,
            StudentXpRepository xpRepository,
            AchievementRepository achievementRepository,
            StudentAchievementRepository studentAchievementRepository,
            StudentProfileRepository studentProfileRepository,
            UserRepository userRepository,
            AuditLogService auditLogService,
            StorageService storageService) {
        this.streakRepository = streakRepository;
        this.activityRepository = activityRepository;
        this.xpRepository = xpRepository;
        this.achievementRepository = achievementRepository;
        this.studentAchievementRepository = studentAchievementRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
        this.storageService = storageService;
    }

    @Transactional(readOnly = true)
    public GamificationSummaryDto getMySummary(Long userId) {
        LocalDate today = LocalDate.now();
        StudentStreak streak = streakRepository.findByStudentId(userId).orElse(null);
        StudentXp xp = xpRepository.findByStudentId(userId).orElse(null);

        int effectiveStreak = computeEffectiveStreak(streak, today);
        int longest = streak != null ? streak.getLongestStreakDays() : 0;
        LocalDate lastDate = streak != null ? streak.getLastActivityDate() : null;
        int goalActivities = streak != null ? streak.getDailyGoalActivities() : 2;
        int goalXp = streak != null ? streak.getDailyGoalXp() : 40;
        int totalActiveDays = streak != null ? streak.getTotalActiveDays() : 0;
        int totalActivities = streak != null ? streak.getTotalActivitiesCompleted() : 0;

        int totalXp = xp != null ? xp.getTotalXp() : 0;
        int level = computeLevel(totalXp);
        int xpIntoLevel = totalXp % XP_PER_LEVEL;

        LocalDate calFrom = today.minusDays(29);
        Map<LocalDate, DailyCalendarCellDto> dailyMap = buildDailyMap(userId, calFrom, today);

        List<DailyCalendarCellDto> streakCalendar = new ArrayList<>();
        for (int i = 29; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            streakCalendar.add(dailyMap.getOrDefault(d, new DailyCalendarCellDto(d, 0, 0)));
        }

        List<DailyCalendarCellDto> weeklyProgress = new ArrayList<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            weeklyProgress.add(dailyMap.getOrDefault(d, new DailyCalendarCellDto(d, 0, 0)));
        }

        DailyCalendarCellDto todayCell = dailyMap.getOrDefault(today, new DailyCalendarCellDto(today, 0, 0));
        boolean goalDone = todayCell.activityCount() >= goalActivities || todayCell.xpEarned() >= goalXp;

        List<ActivityDto> recent = activityRepository
                .findTop20ByStudentIdOrderByActivityDateDescCreatedAtDesc(userId)
                .stream()
                .map(this::toActivityDto)
                .toList();

        List<AchievementDto> achievements = buildStudentAchievementsView(userId);

        return new GamificationSummaryDto(
                effectiveStreak,
                longest,
                lastDate,
                goalActivities,
                goalXp,
                todayCell.activityCount(),
                todayCell.xpEarned(),
                goalDone,
                totalActiveDays,
                totalActivities,
                totalXp,
                level,
                xpIntoLevel,
                XP_PER_LEVEL,
                streakCalendar,
                weeklyProgress,
                recent,
                achievements
        );
    }

    @Transactional
    public LogActivityResult logStudentActivity(Long userId, LogActivityRequest req) {
        return recordActivityInternal(userId, req.activityType(), req.title(), null,
                req.durationMinutes(), req.notes(), LocalDate.now(), false);
    }

    @Transactional
    public void recordSystemActivityIfStudent(
            Long userId,
            LearningActivityType type,
            String title,
            String referenceId) {
        if (studentProfileRepository.findDetailedByUserId(userId).isEmpty()) {
            return;
        }
        recordActivityInternal(userId, type, title, referenceId, null, null, LocalDate.now(), true);
    }

    @Transactional
    public LogActivityResult recordActivityForDate(
            Long userId,
            LearningActivityType type,
            String title,
            String referenceId,
            LocalDate date,
            boolean deduplicateByReference) {
        return recordActivityInternal(userId, type, title, referenceId, null, null, date, deduplicateByReference);
    }

    private LogActivityResult recordActivityInternal(
            Long userId,
            LearningActivityType type,
            String title,
            String referenceId,
            Integer durationMinutes,
            String notes,
            LocalDate activityDate,
            boolean deduplicateByReference) {

        if (deduplicateByReference && referenceId != null
                && activityRepository.existsByStudentIdAndActivityDateAndActivityTypeAndReferenceId(
                        userId, activityDate, type, referenceId)) {
            StudentStreak streak = streakRepository.findByStudentId(userId).orElse(null);
            StudentXp xp = xpRepository.findByStudentId(userId).orElse(null);
            int totalXp = xp != null ? xp.getTotalXp() : 0;
            return new LogActivityResult(
                    null,
                    computeEffectiveStreak(streak, LocalDate.now()),
                    totalXp,
                    computeLevel(totalXp),
                    List.of());
        }

        User student = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        int xpAward = xpForActivity(type);
        DailyLearningActivity activity = new DailyLearningActivity();
        activity.setStudent(student);
        activity.setActivityDate(activityDate);
        activity.setActivityType(type);
        activity.setTitle(title.trim());
        activity.setReferenceId(referenceId);
        activity.setXpEarned(xpAward);
        activity.setDurationMinutes(durationMinutes);
        activity.setNotes(notes != null ? notes.trim() : null);
        activity = activityRepository.save(activity);

        StudentStreak streak = streakRepository.findByStudentId(userId)
                .orElseGet(() -> {
                    StudentStreak s = new StudentStreak();
                    s.setStudent(student);
                    return s;
                });

        updateStreakForDate(streak, activityDate);
        streak.setTotalActivitiesCompleted(streak.getTotalActivitiesCompleted() + 1);
        streak = streakRepository.save(streak);

        StudentXp xp = xpRepository.findByStudentId(userId)
                .orElseGet(() -> {
                    StudentXp sx = new StudentXp();
                    sx.setStudent(student);
                    return sx;
                });
        xp.setTotalXp(xp.getTotalXp() + xpAward);
        xp.setCurrentLevel(computeLevel(xp.getTotalXp()));
        xp = xpRepository.save(xp);

        List<AchievementDto> unlocked = evaluateAndUnlockAchievements(student, streak, xp);
        syncStudentProfileXp(userId, xp);

        return new LogActivityResult(
                toActivityDto(activity),
                streak.getCurrentStreakDays(),
                xp.getTotalXp(),
                xp.getCurrentLevel(),
                unlocked);
    }

    @Transactional
    public GamificationSummaryDto updateDailyGoal(Long userId, UpdateDailyGoalRequest req) {
        User student = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        StudentStreak streak = streakRepository.findByStudentId(userId)
                .orElseGet(() -> {
                    StudentStreak s = new StudentStreak();
                    s.setStudent(student);
                    return s;
                });
        streak.setDailyGoalActivities(req.dailyGoalActivities());
        streak.setDailyGoalXp(req.dailyGoalXp());
        streakRepository.save(streak);
        return getMySummary(userId);
    }

    // --- Admin Achievement Management ---

    @Transactional(readOnly = true)
    public List<AchievementDto> listAllAchievementsForAdmin() {
        return achievementRepository.findAllByOrderByIdAsc().stream()
                .map(a -> toAchievementDto(a, false, null))
                .toList();
    }

    @Transactional
    public AchievementDto createAchievement(AchievementRequest req, CustomUserDetails admin) {
        String code = req.code().trim().toUpperCase();
        if (achievementRepository.findByCodeIgnoreCase(code).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "Achievement code already exists: " + code);
        }
        Achievement a = new Achievement();
        applyAchievement(a, req, code);
        a = achievementRepository.save(a);

        auditLogService.record(admin.getId(), admin.getUsername(), "ACHIEVEMENT_CREATED", "Achievement",
                String.valueOf(a.getId()), "Created achievement '" + a.getTitle() + "' (" + a.getCriteriaType()
                        + " >= " + a.getThresholdValue() + ")");

        return toAchievementDto(a, false, null);
    }

    @Transactional
    public AchievementDto updateAchievement(Long id, AchievementRequest req, CustomUserDetails admin) {
        Achievement a = achievementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Achievement not found"));
        String code = req.code().trim().toUpperCase();
        achievementRepository.findByCodeIgnoreCase(code)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new ApiException(HttpStatus.CONFLICT, "Achievement code already exists: " + code);
                });
        applyAchievement(a, req, code);
        a = achievementRepository.save(a);

        auditLogService.record(admin.getId(), admin.getUsername(), "ACHIEVEMENT_UPDATED", "Achievement",
                String.valueOf(a.getId()), "Updated achievement '" + a.getTitle() + "'");

        return toAchievementDto(a, false, null);
    }

    @Transactional
    public AchievementDto uploadBadgeImage(Long id, MultipartFile imageFile, CustomUserDetails admin) {
        Achievement a = achievementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Achievement not found"));
        String oldKey = a.getBadgeImageKey();
        StoredFile stored = storageService.storeImage(imageFile, "badges");
        a.setBadgeImageKey(stored.storageKey());
        a.setBadgeImageContentType(stored.contentType());
        a.setBadgeImageFilename(stored.originalFilename());
        a = achievementRepository.save(a);
        storageService.deleteIfExists(oldKey);

        auditLogService.record(admin.getId(), admin.getUsername(), "ACHIEVEMENT_IMAGE_UPDATED", "Achievement",
                String.valueOf(id), "Uploaded badge image for '" + a.getTitle() + "'");
        return toAchievementDto(a, false, null);
    }

    @Transactional
    public AchievementDto removeBadgeImage(Long id, CustomUserDetails admin) {
        Achievement a = achievementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Achievement not found"));
        String oldKey = a.getBadgeImageKey();
        a.setBadgeImageKey(null);
        a.setBadgeImageContentType(null);
        a.setBadgeImageFilename(null);
        a = achievementRepository.save(a);
        storageService.deleteIfExists(oldKey);

        auditLogService.record(admin.getId(), admin.getUsername(), "ACHIEVEMENT_IMAGE_REMOVED", "Achievement",
                String.valueOf(id), "Removed badge image for '" + a.getTitle() + "'");
        return toAchievementDto(a, false, null);
    }

    @Transactional(readOnly = true)
    public BadgeImagePayload loadBadgeImage(Long id) {
        Achievement a = achievementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Achievement not found"));
        if (a.getBadgeImageKey() == null) {
            throw new ResourceNotFoundException("Achievement has no custom badge image");
        }
        Resource res = storageService.loadAsResource(a.getBadgeImageKey());
        return new BadgeImagePayload(res, a.getBadgeImageContentType(), a.getBadgeImageFilename());
    }

    @Transactional
    public void deleteAchievement(Long id, CustomUserDetails admin) {
        Achievement a = achievementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Achievement not found"));
        String title = a.getTitle();
        String imgKey = a.getBadgeImageKey();
        studentAchievementRepository.deleteByAchievementId(id);
        achievementRepository.delete(a);
        storageService.deleteIfExists(imgKey);

        auditLogService.record(admin.getId(), admin.getUsername(), "ACHIEVEMENT_DELETED", "Achievement",
                String.valueOf(id), "Deleted achievement '" + title + "'");
    }

    private void applyAchievement(Achievement a, AchievementRequest req, String code) {
        a.setCode(code);
        a.setTitle(req.title().trim());
        a.setDescription(req.description().trim());
        a.setCriteriaType(req.criteriaType());
        a.setThresholdValue(req.thresholdValue());
        a.setXpReward(req.xpReward());
        a.setBadgeIcon(req.badgeIcon() != null && !req.badgeIcon().isBlank() ? req.badgeIcon().trim() : "award");
        a.setActive(req.active() == null || req.active());
    }

    private void updateStreakForDate(StudentStreak streak, LocalDate date) {
        LocalDate last = streak.getLastActivityDate();
        if (last == null) {
            streak.setCurrentStreakDays(1);
            streak.setTotalActiveDays(1);
            streak.setLastActivityDate(date);
        } else if (date.isAfter(last)) {
            if (last.equals(date.minusDays(1))) {
                streak.setCurrentStreakDays(streak.getCurrentStreakDays() + 1);
            } else {
                streak.setCurrentStreakDays(1);
            }
            streak.setTotalActiveDays(streak.getTotalActiveDays() + 1);
            streak.setLastActivityDate(date);
        }
        if (streak.getCurrentStreakDays() > streak.getLongestStreakDays()) {
            streak.setLongestStreakDays(streak.getCurrentStreakDays());
        }
    }

    private List<AchievementDto> evaluateAndUnlockAchievements(User student, StudentStreak streak, StudentXp xp) {
        List<Achievement> activeRules = achievementRepository.findByActiveTrueOrderByThresholdValueAsc();
        Set<Long> alreadyUnlocked = studentAchievementRepository.findDetailedByStudentId(student.getId())
                .stream()
                .map(sa -> sa.getAchievement().getId())
                .collect(Collectors.toSet());

        List<AchievementDto> newlyUnlocked = new ArrayList<>();
        long quizCount = -1;

        for (Achievement rule : activeRules) {
            if (alreadyUnlocked.contains(rule.getId())) {
                continue;
            }
            boolean satisfied = switch (rule.getCriteriaType()) {
                case STREAK_DAYS -> Math.max(streak.getCurrentStreakDays(), streak.getLongestStreakDays())
                        >= rule.getThresholdValue();
                case TOTAL_ACTIVE_DAYS -> streak.getTotalActiveDays() >= rule.getThresholdValue();
                case TOTAL_ACTIVITIES -> streak.getTotalActivitiesCompleted() >= rule.getThresholdValue();
                case TOTAL_XP -> xp.getTotalXp() >= rule.getThresholdValue();
                case QUIZ_COUNT -> {
                    if (quizCount < 0) {
                        quizCount = activityRepository.countByStudentIdAndActivityType(
                                student.getId(), LearningActivityType.QUIZ_COMPLETED);
                    }
                    yield quizCount >= rule.getThresholdValue();
                }
            };

            if (satisfied) {
                StudentAchievement sa = new StudentAchievement();
                sa.setStudent(student);
                sa.setAchievement(rule);
                sa = studentAchievementRepository.save(sa);

                if (rule.getXpReward() > 0) {
                    xp.setTotalXp(xp.getTotalXp() + rule.getXpReward());
                    xp.setCurrentLevel(computeLevel(xp.getTotalXp()));
                    xpRepository.save(xp);
                }

                newlyUnlocked.add(toAchievementDto(rule, true, sa.getUnlockedAt()));
            }
        }
        return newlyUnlocked;
    }

    private void syncStudentProfileXp(Long userId, StudentXp xp) {
        studentProfileRepository.findDetailedByUserId(userId).ifPresent(sp -> {
            sp.setXpPoints(xp.getTotalXp());
            sp.setCurrentLevel(xp.getCurrentLevel());
            studentProfileRepository.save(sp);
        });
    }

    private List<AchievementDto> buildStudentAchievementsView(Long userId) {
        Map<Long, Instant> unlockedMap = new HashMap<>();
        for (StudentAchievement sa : studentAchievementRepository.findDetailedByStudentId(userId)) {
            unlockedMap.put(sa.getAchievement().getId(), sa.getUnlockedAt());
        }
        return achievementRepository.findByActiveTrueOrderByThresholdValueAsc().stream()
                .map(a -> {
                    Instant unlockedAt = unlockedMap.get(a.getId());
                    return toAchievementDto(a, unlockedAt != null, unlockedAt);
                })
                .toList();
    }

    private AchievementDto toAchievementDto(Achievement a, boolean unlocked, Instant unlockedAt) {
        return new AchievementDto(
                a.getId(), a.getCode(), a.getTitle(), a.getDescription(),
                a.getCriteriaType(), a.getThresholdValue(), a.getXpReward(),
                a.getBadgeIcon(), a.getBadgeImageKey() != null, a.isActive(), unlocked, unlockedAt);
    }

    private Map<LocalDate, DailyCalendarCellDto> buildDailyMap(Long userId, LocalDate from, LocalDate to) {
        Map<LocalDate, DailyCalendarCellDto> map = new HashMap<>();
        for (Object[] row : activityRepository.summarizeDailyTotals(userId, from, to)) {
            LocalDate date = (LocalDate) row[0];
            int count = ((Number) row[1]).intValue();
            int xp = ((Number) row[2]).intValue();
            map.put(date, new DailyCalendarCellDto(date, count, xp));
        }
        return map;
    }

    private int computeEffectiveStreak(StudentStreak streak, LocalDate today) {
        if (streak == null || streak.getLastActivityDate() == null) {
            return 0;
        }
        if (streak.getLastActivityDate().isBefore(today.minusDays(1))) {
            return 0;
        }
        return streak.getCurrentStreakDays();
    }

    private int computeLevel(int totalXp) {
        return 1 + (Math.max(0, totalXp) / XP_PER_LEVEL);
    }

    private int xpForActivity(LearningActivityType type) {
        return switch (type) {
            case PAPER_PREVIEWED -> 10;
            case PAPER_DOWNLOADED -> 15;
            case TOPIC_REVISION -> 20;
            case STUDY_SESSION -> 25;
            case PAPER_SOLVED, ROADMAP_SKILL -> 30;
            case QUIZ_COMPLETED -> 35;
        };
    }

    private ActivityDto toActivityDto(DailyLearningActivity a) {
        return new ActivityDto(
                a.getId(),
                a.getActivityDate(),
                a.getActivityType(),
                a.getTitle(),
                a.getXpEarned(),
                a.getDurationMinutes(),
                a.getNotes(),
                a.getCreatedAt()
        );
    }
}
