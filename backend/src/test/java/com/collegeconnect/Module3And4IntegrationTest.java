package com.collegeconnect;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.annotation.DirtiesContext.ClassMode;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = ClassMode.AFTER_CLASS)
class Module3And4IntegrationTest {

    @Autowired private MockMvc mockMvc;
    private final ObjectMapper objectMapper = new ObjectMapper();

    private String loginAdmin() throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"test-admin@college.edu\",\"password\":\"TestAdminPassword@2026\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }

    private String registerStudent(String name, String email, String roll, long deptId, long semId) throws Exception {
        String payload = String.format(
                "{\"fullName\":\"%s\",\"email\":\"%s\",\"password\":\"StudentPass@123\","
                        + "\"rollNumber\":\"%s\",\"departmentId\":%d,\"semesterId\":%d}",
                name, email, roll, deptId, semId);
        MvcResult res = mockMvc.perform(post("/api/auth/student/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void module3GamificationAndModule4PlacementsEndToEnd() throws Exception {
        String adminToken = loginAdmin();

        // Academic prerequisites
        long deptId = objectMapper.readTree(mockMvc.perform(post("/api/admin/academics/departments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"IT\",\"name\":\"Information Tech\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        long semId = objectMapper.readTree(mockMvc.perform(post("/api/admin/academics/semesters")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"number\":6,\"label\":\"Semester 6\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        String student1 = registerStudent("Alice Dev", "alice@college.edu", "IT26B001", deptId, semId);
        String student2 = registerStudent("Bob Peer", "bob@college.edu", "IT26B002", deptId, semId);

        // --- MODULE 3: Admin Achievements & Student Streaks/XP ---
        mockMvc.perform(post("/api/admin/achievements")
                        .header("Authorization", "Bearer " + student1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"HACK\",\"title\":\"Hack\",\"description\":\"Blocked\",\"criteriaType\":\"TOTAL_ACTIVITIES\",\"thresholdValue\":1,\"xpReward\":10}"))
                .andExpect(status().isForbidden());

        long badgeId = objectMapper.readTree(mockMvc.perform(post("/api/admin/achievements")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"FIRST_DAY\",\"title\":\"First Day\",\"description\":\"Complete your first learning activity.\",\"criteriaType\":\"TOTAL_ACTIVITIES\",\"thresholdValue\":1,\"xpReward\":50,\"badgeIcon\":\"sparkles\",\"active\":true}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value("FIRST_DAY"))
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        byte[] minimalPng = new byte[] {
                (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
                0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52
        };
        MockMultipartFile badgeImg = new MockMultipartFile("image", "badge.png", "image/png", minimalPng);
        mockMvc.perform(multipart("/api/admin/achievements/" + badgeId + "/image").file(badgeImg)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasBadgeImage").value(true));

        mockMvc.perform(get("/api/gamification/achievements/" + badgeId + "/image")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG));

        mockMvc.perform(put("/api/gamification/goal")
                        .header("Authorization", "Bearer " + student1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"dailyGoalActivities\":1,\"dailyGoalXp\":20}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dailyGoalActivities").value(1));

        // Student 1 logs a study session -> unlocks FIRST_DAY (+50 bonus XP + 25 activity XP = 75 XP)
        mockMvc.perform(post("/api/gamification/activities")
                        .header("Authorization", "Bearer " + student1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"activityType\":\"STUDY_SESSION\",\"title\":\"Revised Trees & Graphs\",\"durationMinutes\":60}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.currentStreakDays").value(1))
                .andExpect(jsonPath("$.totalXp").value(75))
                .andExpect(jsonPath("$.newlyUnlocked[0].code").value("FIRST_DAY"));

        // Student 2's private progress remains 0
        mockMvc.perform(get("/api/gamification/me")
                        .header("Authorization", "Bearer " + student2))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalXp").value(0))
                .andExpect(jsonPath("$.currentStreakDays").value(0));

        // --- MODULE 4: Placement News & Resources ---
        mockMvc.perform(post("/api/admin/placements/news")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format(
                                "{\"title\":\"Backend Intern Drive\",\"companyName\":\"CloudScale\",\"newsType\":\"INTERNSHIP\","
                                        + "\"summary\":\"Summer Java/Spring internship\",\"content\":\"Apply before Friday.\",\"departmentId\":%d,\"pinned\":true}",
                                deptId)))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/placements/news").param("newsType", "INTERNSHIP")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].companyName").value("CloudScale"));

        long resourceId = objectMapper.readTree(mockMvc.perform(post("/api/admin/placements/resources")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"SQL Indexing Guide\",\"category\":\"SQL_DBMS\",\"difficulty\":\"INTERMEDIATE\",\"description\":\"B-Tree and composite indexes\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/placements/resources/" + resourceId + "/bookmark")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/placements/resources").param("bookmarkedOnly", "true")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));

        mockMvc.perform(get("/api/placements/resources").param("bookmarkedOnly", "true")
                        .header("Authorization", "Bearer " + student2))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        // --- MODULE 4: Interactive Career Roadmap, Reorder & Level Unlocking ---
        long pathId = objectMapper.readTree(mockMvc.perform(post("/api/admin/placements/roadmaps")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Java Backend Developer\",\"jobRole\":\"Backend Engineer\",\"description\":\"Zero to Spring Boot pro\",\"published\":true}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        JsonNode afterLvl1 = objectMapper.readTree(mockMvc.perform(post("/api/admin/placements/roadmaps/" + pathId + "/levels")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Level 1 – Java Fundamentals\",\"milestoneBadgeTitle\":\"Java Core\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString());
        long level1Id = afterLvl1.get("levels").get(0).get("id").asLong();

        JsonNode afterLvl2 = objectMapper.readTree(mockMvc.perform(post("/api/admin/placements/roadmaps/" + pathId + "/levels")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Level 2 – Spring Boot\",\"milestoneBadgeTitle\":\"Spring Pro\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString());
        long level2Id = afterLvl2.get("levels").get(1).get("id").asLong();

        // Reorder levels then reorder back
        mockMvc.perform(put("/api/admin/placements/roadmaps/" + pathId + "/levels/reorder")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format("{\"levelIds\":[%d,%d]}", level2Id, level1Id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.levels[0].id").value(level2Id));

        mockMvc.perform(put("/api/admin/placements/roadmaps/" + pathId + "/levels/reorder")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format("{\"levelIds\":[%d,%d]}", level1Id, level2Id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.levels[0].id").value(level1Id));

        JsonNode withSkill1 = objectMapper.readTree(mockMvc.perform(post("/api/admin/placements/roadmaps/levels/" + level1Id + "/skills")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"OOP & Collections\",\"practicalAssignment\":\"Build LRU Cache\",\"xpReward\":30}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString());
        long skill1Id = withSkill1.get("levels").get(0).get("skills").get(0).get("id").asLong();

        JsonNode withSkill2 = objectMapper.readTree(mockMvc.perform(post("/api/admin/placements/roadmaps/levels/" + level2Id + "/skills")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"REST APIs & JWT\",\"xpReward\":30}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString());
        long skill2Id = withSkill2.get("levels").get(1).get("skills").get(0).get("id").asLong();

        // Student 1 enrolls: Level 1 unlocked, Level 2 locked
        mockMvc.perform(post("/api/placements/roadmaps/" + pathId + "/enroll")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enrolled").value(true))
                .andExpect(jsonPath("$.levels[0].unlocked").value(true))
                .andExpect(jsonPath("$.levels[1].unlocked").value(false));

        // Cannot complete Level 2 skill while Level 2 is locked
        mockMvc.perform(post("/api/placements/roadmaps/skills/" + skill2Id + "/complete")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isBadRequest());

        // Complete Level 1 skill -> Level 2 unlocks!
        mockMvc.perform(post("/api/placements/roadmaps/skills/" + skill1Id + "/complete")
                        .header("Authorization", "Bearer " + student1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"submissionNote\":\"https://github.com/alice/lru-cache\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.levels[0].completed").value(true))
                .andExpect(jsonPath("$.levels[1].unlocked").value(true))
                .andExpect(jsonPath("$.progressPercent").value(50));

        // Student 2's roadmap enrollment remains false
        mockMvc.perform(get("/api/placements/roadmaps/" + pathId)
                        .header("Authorization", "Bearer " + student2))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enrolled").value(false))
                .andExpect(jsonPath("$.progressPercent").value(0));

        // Cleanup skill delete test
        mockMvc.perform(delete("/api/admin/placements/roadmaps/skills/" + skill2Id)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }
}
