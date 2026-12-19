package com.collegeconnect.placements;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "roadmap_skills")
public class RoadmapSkill {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "level_id", nullable = false)
    private RoadmapLevel level;

    @Column(nullable = false)
    private Integer skillOrder = 1;

    @Column(nullable = false, length = 140)
    private String title;

    @Column(length = 600)
    private String description;

    @Column(length = 500)
    private String videoUrl;

    @Column(length = 500)
    private String docsUrl;

    @Column(length = 500)
    private String practicalAssignment;

    @Column(nullable = false)
    private Integer xpReward = 30;

    public Long getId() { return id; }
    public RoadmapLevel getLevel() { return level; }
    public void setLevel(RoadmapLevel level) { this.level = level; }
    public Integer getSkillOrder() { return skillOrder; }
    public void setSkillOrder(Integer skillOrder) { this.skillOrder = skillOrder; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getVideoUrl() { return videoUrl; }
    public void setVideoUrl(String videoUrl) { this.videoUrl = videoUrl; }
    public String getDocsUrl() { return docsUrl; }
    public void setDocsUrl(String docsUrl) { this.docsUrl = docsUrl; }
    public String getPracticalAssignment() { return practicalAssignment; }
    public void setPracticalAssignment(String practicalAssignment) { this.practicalAssignment = practicalAssignment; }
    public Integer getXpReward() { return xpReward; }
    public void setXpReward(Integer xpReward) { this.xpReward = xpReward; }
}
