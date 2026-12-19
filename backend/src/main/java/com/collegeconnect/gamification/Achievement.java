package com.collegeconnect.gamification;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "achievements")
public class Achievement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 40)
    private String code;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(nullable = false, length = 400)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private AchievementCriteriaType criteriaType;

    @Column(nullable = false)
    private Integer thresholdValue;

    @Column(nullable = false)
    private Integer xpReward = 50;

    @Column(nullable = false, length = 40)
    private String badgeIcon = "award";

    @Column(length = 500)
    private String badgeImageKey;

    @Column(length = 80)
    private String badgeImageContentType;

    @Column(length = 255)
    private String badgeImageFilename;

    @Column(nullable = false)
    private boolean active = true;

    public Long getId() { return id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public AchievementCriteriaType getCriteriaType() { return criteriaType; }
    public void setCriteriaType(AchievementCriteriaType criteriaType) { this.criteriaType = criteriaType; }
    public Integer getThresholdValue() { return thresholdValue; }
    public void setThresholdValue(Integer thresholdValue) { this.thresholdValue = thresholdValue; }
    public Integer getXpReward() { return xpReward; }
    public void setXpReward(Integer xpReward) { this.xpReward = xpReward; }
    public String getBadgeIcon() { return badgeIcon; }
    public void setBadgeIcon(String badgeIcon) { this.badgeIcon = badgeIcon; }
    public String getBadgeImageKey() { return badgeImageKey; }
    public void setBadgeImageKey(String badgeImageKey) { this.badgeImageKey = badgeImageKey; }
    public String getBadgeImageContentType() { return badgeImageContentType; }
    public void setBadgeImageContentType(String badgeImageContentType) { this.badgeImageContentType = badgeImageContentType; }
    public String getBadgeImageFilename() { return badgeImageFilename; }
    public void setBadgeImageFilename(String badgeImageFilename) { this.badgeImageFilename = badgeImageFilename; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
