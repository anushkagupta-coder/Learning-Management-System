package com.collegeconnect.gamification;

import com.collegeconnect.auth.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "student_streaks")
public class StudentStreak {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false, unique = true)
    private User student;

    @Column(nullable = false)
    private Integer currentStreakDays = 0;

    @Column(nullable = false)
    private Integer longestStreakDays = 0;

    private LocalDate lastActivityDate;

    @Column(nullable = false)
    private Integer dailyGoalActivities = 2;

    @Column(nullable = false)
    private Integer dailyGoalXp = 40;

    @Column(nullable = false)
    private Integer totalActiveDays = 0;

    @Column(nullable = false)
    private Integer totalActivitiesCompleted = 0;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public User getStudent() { return student; }
    public void setStudent(User student) { this.student = student; }
    public Integer getCurrentStreakDays() { return currentStreakDays; }
    public void setCurrentStreakDays(Integer currentStreakDays) { this.currentStreakDays = currentStreakDays; }
    public Integer getLongestStreakDays() { return longestStreakDays; }
    public void setLongestStreakDays(Integer longestStreakDays) { this.longestStreakDays = longestStreakDays; }
    public LocalDate getLastActivityDate() { return lastActivityDate; }
    public void setLastActivityDate(LocalDate lastActivityDate) { this.lastActivityDate = lastActivityDate; }
    public Integer getDailyGoalActivities() { return dailyGoalActivities; }
    public void setDailyGoalActivities(Integer dailyGoalActivities) { this.dailyGoalActivities = dailyGoalActivities; }
    public Integer getDailyGoalXp() { return dailyGoalXp; }
    public void setDailyGoalXp(Integer dailyGoalXp) { this.dailyGoalXp = dailyGoalXp; }
    public Integer getTotalActiveDays() { return totalActiveDays; }
    public void setTotalActiveDays(Integer totalActiveDays) { this.totalActiveDays = totalActiveDays; }
    public Integer getTotalActivitiesCompleted() { return totalActivitiesCompleted; }
    public void setTotalActivitiesCompleted(Integer totalActivitiesCompleted) { this.totalActivitiesCompleted = totalActivitiesCompleted; }
}
