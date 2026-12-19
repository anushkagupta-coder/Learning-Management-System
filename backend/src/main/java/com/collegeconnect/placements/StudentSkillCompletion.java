package com.collegeconnect.placements;

import com.collegeconnect.auth.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;

@Entity
@Table(
        name = "student_skill_completions",
        uniqueConstraints = @UniqueConstraint(columnNames = {"student_id", "skill_id"})
)
public class StudentSkillCompletion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "skill_id", nullable = false)
    private RoadmapSkill skill;

    @Column(length = 400)
    private String submissionNote;

    @Column(nullable = false, updatable = false)
    private Instant completedAt;

    @PrePersist
    void onCreate() {
        this.completedAt = Instant.now();
    }

    public Long getId() { return id; }
    public User getStudent() { return student; }
    public void setStudent(User student) { this.student = student; }
    public RoadmapSkill getSkill() { return skill; }
    public void setSkill(RoadmapSkill skill) { this.skill = skill; }
    public String getSubmissionNote() { return submissionNote; }
    public void setSubmissionNote(String submissionNote) { this.submissionNote = submissionNote; }
    public Instant getCompletedAt() { return completedAt; }
}
