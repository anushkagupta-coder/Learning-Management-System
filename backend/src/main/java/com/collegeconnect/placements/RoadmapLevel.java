package com.collegeconnect.placements;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "roadmap_levels")
public class RoadmapLevel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "career_path_id", nullable = false)
    private CareerPath careerPath;

    @Column(nullable = false)
    private Integer levelOrder;

    @Column(nullable = false, length = 140)
    private String title;

    @Column(length = 500)
    private String description;

    @Column(length = 120)
    private String milestoneBadgeTitle;

    /**
     * Minimum number of skills in this level required to unlock the next level.
     * Null means all skills in this level must be completed.
     */
    private Integer requiredSkillsCount;

    @OneToMany(mappedBy = "level", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("skillOrder ASC, id ASC")
    private List<RoadmapSkill> skills = new ArrayList<>();

    public Long getId() { return id; }
    public CareerPath getCareerPath() { return careerPath; }
    public void setCareerPath(CareerPath careerPath) { this.careerPath = careerPath; }
    public Integer getLevelOrder() { return levelOrder; }
    public void setLevelOrder(Integer levelOrder) { this.levelOrder = levelOrder; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getMilestoneBadgeTitle() { return milestoneBadgeTitle; }
    public void setMilestoneBadgeTitle(String milestoneBadgeTitle) { this.milestoneBadgeTitle = milestoneBadgeTitle; }
    public Integer getRequiredSkillsCount() { return requiredSkillsCount; }
    public void setRequiredSkillsCount(Integer requiredSkillsCount) { this.requiredSkillsCount = requiredSkillsCount; }
    public List<RoadmapSkill> getSkills() { return skills; }
}
