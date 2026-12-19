package com.collegeconnect;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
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
class Module5And6IntegrationTest {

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

    private JsonNode registerStudent(String name, String email, String roll, long deptId, long semId) throws Exception {
        String payload = String.format(
                "{\"fullName\":\"%s\",\"email\":\"%s\",\"password\":\"StudentPass@123\","
                        + "\"rollNumber\":\"%s\",\"departmentId\":%d,\"semesterId\":%d}",
                name, email, roll, deptId, semId);
        MvcResult res = mockMvc.perform(post("/api/auth/student/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString());
    }

    @Test
    void module5CommunityAndModule6NotesWithAsyncAiEndToEnd() throws Exception {
        String adminToken = loginAdmin();

        long deptId = objectMapper.readTree(mockMvc.perform(post("/api/admin/academics/departments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"ECE\",\"name\":\"Electronics\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        long semId = objectMapper.readTree(mockMvc.perform(post("/api/admin/academics/semesters")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"number\":4,\"label\":\"Semester 4\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        long subId = objectMapper.readTree(mockMvc.perform(post("/api/admin/academics/subjects")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format(
                                "{\"code\":\"EC401\",\"name\":\"Digital Signal Processing\",\"departmentId\":%d,\"semesterId\":%d,\"credits\":4}",
                                deptId, semId)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        JsonNode s1Auth = registerStudent("Priya Rao", "priya@college.edu", "EC26B001", deptId, semId);
        JsonNode s2Auth = registerStudent("Rohan Das", "rohan@college.edu", "EC26B002", deptId, semId);
        String student1 = s1Auth.get("token").asText();
        String student2 = s2Auth.get("token").asText();
        long student2UserId = s2Auth.get("user").get("id").asLong();

        // --- MODULE 5: Anonymous doubt, reply, upvote, solve, report, moderation ---
        long postId = objectMapper.readTree(mockMvc.perform(post("/api/community/posts")
                        .header("Authorization", "Bearer " + student1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format(
                                "{\"title\":\"Confused about FFT butterfly diagram\",\"content\":\"How does bit-reversal ordering work in radix-2 FFT?\",\"subjectTag\":\"DSP\",\"departmentId\":%d,\"anonymous\":true}",
                                deptId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.authorDisplayName").value("Anonymous Student"))
                .andExpect(jsonPath("$.mine").value(true))
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        // Student 2 sees Anonymous Student and mine=false
        mockMvc.perform(get("/api/community/posts/" + postId)
                        .header("Authorization", "Bearer " + student2))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.post.authorDisplayName").value("Anonymous Student"))
                .andExpect(jsonPath("$.post.mine").value(false));

        long replyId = objectMapper.readTree(mockMvc.perform(post("/api/community/posts/" + postId + "/replies")
                        .header("Authorization", "Bearer " + student2)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"Reverse the binary bits of each index from 0 to N-1 before stage 1.\",\"anonymous\":false}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.authorDisplayName").value("Rohan Das"))
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/community/replies/" + replyId + "/upvote")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.upvoteCount").value(1));

        mockMvc.perform(post("/api/community/posts/" + postId + "/solve")
                        .header("Authorization", "Bearer " + student1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format("{\"acceptedReplyId\":%d}", replyId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.post.solved").value(true))
                .andExpect(jsonPath("$.replies[0].accepted").value(true));

        // Report + Admin restrict/unrestrict
        mockMvc.perform(post("/api/community/reports")
                        .header("Authorization", "Bearer " + student1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format("{\"postId\":%d,\"reason\":\"Spam check\",\"details\":\"Testing moderation\"}", postId)))
                .andExpect(status().isCreated());

        long reportId = objectMapper.readTree(mockMvc.perform(get("/api/admin/community/reports").param("status", "OPEN")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get(0).get("id").asLong();

        mockMvc.perform(patch("/api/admin/community/reports/" + reportId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"DISMISSED\",\"removeTarget\":false,\"reviewNote\":\"Valid question\"}"))
                .andExpect(status().isNoContent());

        mockMvc.perform(post("/api/admin/community/restrictions")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format("{\"userId\":%d,\"reason\":\"Temporary cooldown\"}", student2UserId)))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/community/posts")
                        .header("Authorization", "Bearer " + student2)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Blocked post\",\"content\":\"Should fail while restricted\",\"subjectTag\":\"DSP\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/admin/community/restrictions/" + student2UserId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());

        // --- MODULE 6: Notes Upload, Folders, Async AI Jobs ---
        String noteMeta = String.format(
                "{\"title\":\"Unit 1 FFT Notes\",\"topicName\":\"Fast Fourier Transform\",\"facultyName\":\"Dr. Kulkarni\","
                        + "\"description\":\"Radix-2 decimation in time\",\"tags\":\"fft,dsp,butterfly\","
                        + "\"departmentId\":%d,\"semesterId\":%d,\"subjectId\":%d}",
                deptId, semId, subId);
        MockMultipartFile metaPart = new MockMultipartFile("metadata", "", "application/json",
                noteMeta.getBytes(StandardCharsets.UTF_8));
        MockMultipartFile pdfPart = new MockMultipartFile("file", "fft-notes.pdf", "application/pdf",
                TestPdfFactory.createMinimalPdf("Fast Fourier Transform uses butterfly stages and twiddle factors."));

        long noteId = objectMapper.readTree(mockMvc.perform(multipart("/api/admin/notes").file(metaPart).file(pdfPart)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(get("/api/notes/" + noteId + "/preview")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF));

        mockMvc.perform(put("/api/notes/" + noteId + "/bookmark")
                        .header("Authorization", "Bearer " + student1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"folderName\":\"Exam Revision\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookmarkFolder").value("Exam Revision"));

        mockMvc.perform(get("/api/notes").param("folderName", "Exam Revision")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));

        // Enqueue async AI ASK_NOTES & QUIZ jobs
        long askJobId = objectMapper.readTree(mockMvc.perform(post("/api/notes/" + noteId + "/ai-jobs")
                        .header("Authorization", "Bearer " + student1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"jobType\":\"ASK_NOTES\",\"promptOrQuestion\":\"What does FFT use?\"}"))
                .andExpect(status().isAccepted())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        await().atMost(Duration.ofSeconds(10)).untilAsserted(() -> {
            MvcResult res = mockMvc.perform(get("/api/notes/ai-jobs/" + askJobId)
                            .header("Authorization", "Bearer " + student1))
                    .andExpect(status().isOk())
                    .andReturn();
            JsonNode job = objectMapper.readTree(res.getResponse().getContentAsString());
            assertThat(job.get("status").asText()).isEqualTo("COMPLETED");
            assertThat(job.get("resultJson").asText()).contains("butterfly");
        });

        // Privacy: Student 2 cannot inspect Student 1's AI job
        mockMvc.perform(get("/api/notes/ai-jobs/" + askJobId)
                        .header("Authorization", "Bearer " + student2))
                .andExpect(status().isNotFound());
    }
}
