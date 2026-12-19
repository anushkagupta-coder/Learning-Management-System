package com.collegeconnect;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.annotation.DirtiesContext.ClassMode;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = ClassMode.AFTER_CLASS)
class Module8MockTestsIntegrationTest {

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
    void module8MockTestsScoringPrivacyAndAnalyticsEndToEnd() throws Exception {
        String adminToken = loginAdmin();

        long deptId = objectMapper.readTree(mockMvc.perform(post("/api/admin/academics/departments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"CSE2\",\"name\":\"Computer Engg\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        long semId = objectMapper.readTree(mockMvc.perform(post("/api/admin/academics/semesters")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"number\":7,\"label\":\"Semester 7\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        String student1 = registerStudent("Kiran Patel", "kiran@college.edu", "CS27B001", deptId, semId);
        String student2 = registerStudent("Meera Nair", "meera@college.edu", "CS27B002", deptId, semId);

        long testId = objectMapper.readTree(mockMvc.perform(post("/api/admin/mock-tests")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Java & Algorithms Mock 1\",\"category\":\"TECHNICAL\",\"durationMinutes\":20,\"passingPercentage\":50,\"published\":true}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/admin/mock-tests/" + testId + "/questions")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"questionText\":\"Time complexity of binary search?\",\"optionA\":\"O(n)\",\"optionB\":\"O(log n)\",\"optionC\":\"O(n log n)\",\"optionD\":\"O(1)\",\"correctOption\":\"B\",\"marks\":2,\"explanation\":\"Halves the search space every step.\"}"))
                .andExpect(status().isCreated());

        JsonNode afterQ2 = objectMapper.readTree(mockMvc.perform(post("/api/admin/mock-tests/" + testId + "/questions")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"questionText\":\"Which collection preserves insertion order?\",\"optionA\":\"HashSet\",\"optionB\":\"TreeSet\",\"optionC\":\"LinkedHashSet\",\"optionD\":\"PriorityQueue\",\"correctOption\":\"C\",\"marks\":2,\"explanation\":\"LinkedHashSet maintains doubly-linked insertion order.\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString());

        long q1Id = afterQ2.get("questions").get(0).get("id").asLong();
        long q2Id = afterQ2.get("questions").get(1).get("id").asLong();

        // Student 1 starts attempt -> answers not exposed before submission
        MvcResult startRes = mockMvc.perform(post("/api/mock-tests/" + testId + "/start")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questions.length()").value(2))
                .andReturn();
        String startJson = startRes.getResponse().getContentAsString();
        assertThat(startJson).doesNotContain("correctOption");
        assertThat(startJson).doesNotContain("Halves the search space");
        long attemptId = objectMapper.readTree(startJson).get("attemptId").asLong();

        // Submit 1 correct (B) and 1 wrong (A) -> 2/4 = 50% (passed!)
        String submitBody = String.format(
                "{\"answers\":{\"%d\":\"B\",\"%d\":\"A\"},\"timeSpentSeconds\":120}",
                q1Id, q2Id);
        mockMvc.perform(post("/api/mock-tests/attempts/" + attemptId + "/submit")
                        .header("Authorization", "Bearer " + student1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(submitBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.score").value(2))
                .andExpect(jsonPath("$.totalMarks").value(4))
                .andExpect(jsonPath("$.percentage").value(50))
                .andExpect(jsonPath("$.passed").value(true))
                .andExpect(jsonPath("$.review[0].explanation").value("Halves the search space every step."));

        // Gamification XP awarded (+35 XP for QUIZ_COMPLETED)
        mockMvc.perform(get("/api/gamification/me")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalXp").value(35));

        // Strict privacy: Student 2 cannot access Student 1's attempt result
        mockMvc.perform(get("/api/mock-tests/attempts/" + attemptId)
                        .header("Authorization", "Bearer " + student2))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/mock-tests/my-attempts")
                        .header("Authorization", "Bearer " + student2))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        // Admin aggregate analytics
        mockMvc.perform(get("/api/admin/mock-tests/" + testId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.submittedAttemptsCount").value(1))
                .andExpect(jsonPath("$.averagePercentage").value(50.0))
                .andExpect(jsonPath("$.passRatePercentage").value(100.0));
    }
}
