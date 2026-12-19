package com.collegeconnect;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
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
class Module7NewsIntegrationTest {

    @Autowired private MockMvc mockMvc;
    private final ObjectMapper objectMapper = new ObjectMapper();

    private static final byte[] MINIMAL_PNG = new byte[] {
            (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52
    };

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
    void module7NewsPublishImageAndScheduledAnnouncements() throws Exception {
        String adminToken = loginAdmin();

        long deptId = objectMapper.readTree(mockMvc.perform(post("/api/admin/academics/departments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"MECH\",\"name\":\"Mechanical\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        long semId = objectMapper.readTree(mockMvc.perform(post("/api/admin/academics/semesters")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"number\":2,\"label\":\"Semester 2\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        String student1 = registerStudent("Neha Kapoor", "neha@college.edu", "ME26B001", deptId, semId);
        String student2 = registerStudent("Vikram Joshi", "vikram@college.edu", "ME26B002", deptId, semId);

        // Reject invalid non-PNG image
        MockMultipartFile liveMeta = new MockMultipartFile("metadata", "", "application/json",
                "{\"title\":\"Smart India Hackathon 2026\",\"category\":\"HACKATHON\",\"summary\":\"Register teams of 6\",\"content\":\"Problem statements live now.\",\"pinned\":true}"
                        .getBytes(StandardCharsets.UTF_8));
        MockMultipartFile fakeImg = new MockMultipartFile("image", "hack.png", "image/png",
                "FAKE_IMAGE".getBytes(StandardCharsets.UTF_8));

        mockMvc.perform(multipart("/api/admin/news").file(liveMeta).file(fakeImg)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());

        // Publish live hackathon news with valid PNG image
        MockMultipartFile realPng = new MockMultipartFile("image", "banner.png", "image/png", MINIMAL_PNG);
        long liveId = objectMapper.readTree(mockMvc.perform(multipart("/api/admin/news").file(liveMeta).file(realPng)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.hasImage").value(true))
                .andExpect(jsonPath("$.published").value(true))
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        // Schedule future announcement
        String futureIso = Instant.now().plusSeconds(3600).toString();
        String scheduledJson = String.format(
                "{\"title\":\"Future Exam Timetable\",\"category\":\"EXAM_NOTICE\",\"summary\":\"Scheduled release\",\"content\":\"Will be visible later.\",\"scheduledFor\":\"%s\"}",
                futureIso);
        MockMultipartFile scheduledMeta = new MockMultipartFile("metadata", "", "application/json",
                scheduledJson.getBytes(StandardCharsets.UTF_8));

        JsonNode scheduledNode = objectMapper.readTree(mockMvc.perform(multipart("/api/admin/news").file(scheduledMeta)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.published").value(false))
                .andReturn().getResponse().getContentAsString());
        long scheduledId = scheduledNode.get("id").asLong();

        // Student sees only live news (1 item), admin sees both (2 items)
        mockMvc.perform(get("/api/news")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(liveId));

        mockMvc.perform(get("/api/admin/news")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));

        // Student cannot bookmark or view scheduled announcement
        mockMvc.perform(post("/api/news/" + scheduledId + "/bookmark")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isNotFound());

        // Student fetches authorized banner image and bookmarks live item privately
        mockMvc.perform(get("/api/news/" + liveId + "/image")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG));

        mockMvc.perform(post("/api/news/" + liveId + "/bookmark")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/news").param("bookmarkedOnly", "true")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));

        mockMvc.perform(get("/api/news").param("bookmarkedOnly", "true")
                        .header("Authorization", "Bearer " + student2))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }
}
