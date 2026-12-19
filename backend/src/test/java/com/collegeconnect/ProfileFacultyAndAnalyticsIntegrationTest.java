package com.collegeconnect;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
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
class ProfileFacultyAndAnalyticsIntegrationTest {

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

    @Test
    void studentProfileFacultyRbacAndAdminAnalyticsEndToEnd() throws Exception {
        String adminToken = loginAdmin();

        long deptId = objectMapper.readTree(mockMvc.perform(post("/api/admin/academics/departments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"AIML\",\"name\":\"AI & ML\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        long semId = objectMapper.readTree(mockMvc.perform(post("/api/admin/academics/semesters")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"number\":5,\"label\":\"Semester 5\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        long sub1Id = objectMapper.readTree(mockMvc.perform(post("/api/admin/academics/subjects")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format(
                                "{\"code\":\"AI501\",\"name\":\"Machine Learning\",\"departmentId\":%d,\"semesterId\":%d,\"credits\":4}",
                                deptId, semId)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        long sub2Id = objectMapper.readTree(mockMvc.perform(post("/api/admin/academics/subjects")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format(
                                "{\"code\":\"AI502\",\"name\":\"Compiler Design\",\"departmentId\":%d,\"semesterId\":%d,\"credits\":4}",
                                deptId, semId)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        // Admin creates student record
        JsonNode createdStudent = objectMapper.readTree(mockMvc.perform(post("/api/admin/users/students")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format(
                                "{\"fullName\":\"Riya Sharma\",\"email\":\"riya@college.edu\",\"password\":\"InitPass@123\","
                                        + "\"rollNumber\":\"AI25B001\",\"departmentId\":%d,\"semesterId\":%d}",
                                deptId, semId)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString());
        long studentUserId = createdStudent.get("userId").asLong();

        String studentToken = objectMapper.readTree(mockMvc.perform(post("/api/auth/student/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"riya@college.edu\",\"password\":\"InitPass@123\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get("token").asText();

        // Student updates own profile & changes password
        mockMvc.perform(put("/api/auth/me")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format("{\"fullName\":\"Riya S. Sharma\",\"departmentId\":%d,\"semesterId\":%d}",
                                deptId, semId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Riya S. Sharma"));

        mockMvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"InitPass@123\",\"newPassword\":\"NewPass@456\"}"))
                .andExpect(status().isNoContent());

        mockMvc.perform(post("/api/auth/student/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"riya@college.edu\",\"password\":\"NewPass@456\"}"))
                .andExpect(status().isOk());

        // Admin creates faculty assigned only to sub1Id
        mockMvc.perform(post("/api/admin/users/faculty")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format(
                                "{\"fullName\":\"Prof. Arjun Mehta\",\"email\":\"arjun@college.edu\",\"password\":\"Faculty@123\","
                                        + "\"employeeCode\":\"FAC-001\",\"designation\":\"Associate Professor\",\"departmentId\":%d,\"assignedSubjectIds\":[%d]}",
                                deptId, sub1Id)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.assignedSubjects[0].code").value("AI501"));

        String facultyToken = objectMapper.readTree(mockMvc.perform(post("/api/auth/faculty/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"arjun@college.edu\",\"password\":\"Faculty@123\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get("token").asText();

        // Faculty cannot call admin APIs
        mockMvc.perform(get("/api/admin/analytics")
                        .header("Authorization", "Bearer " + facultyToken))
                .andExpect(status().isForbidden());

        // Faculty can upload notes for assigned subject (sub1Id) but NOT unassigned subject (sub2Id)
        MockMultipartFile pdfPart = new MockMultipartFile("file", "ml.pdf", "application/pdf",
                TestPdfFactory.createMinimalPdf("Linear Regression"));
        MockMultipartFile sub1Meta = new MockMultipartFile("metadata", "", "application/json",
                String.format("{\"title\":\"ML Unit 1\",\"topicName\":\"Regression\",\"departmentId\":%d,\"semesterId\":%d,\"subjectId\":%d}",
                        deptId, semId, sub1Id).getBytes(StandardCharsets.UTF_8));
        MockMultipartFile sub2Meta = new MockMultipartFile("metadata", "", "application/json",
                String.format("{\"title\":\"Compiler Unit 1\",\"topicName\":\"Lexing\",\"departmentId\":%d,\"semesterId\":%d,\"subjectId\":%d}",
                        deptId, semId, sub2Id).getBytes(StandardCharsets.UTF_8));

        mockMvc.perform(multipart("/api/faculty/notes").file(sub1Meta).file(pdfPart)
                        .header("Authorization", "Bearer " + facultyToken))
                .andExpect(status().isCreated());

        mockMvc.perform(multipart("/api/faculty/notes").file(sub2Meta).file(pdfPart)
                        .header("Authorization", "Bearer " + facultyToken))
                .andExpect(status().isForbidden());

        // Faculty can publish ACADEMIC_UPDATE but NOT PLACEMENT_NEWS
        MockMultipartFile academicNews = new MockMultipartFile("metadata", "", "application/json",
                "{\"title\":\"ML Lab Schedule\",\"category\":\"ACADEMIC_UPDATE\",\"summary\":\"Lab starts Monday\",\"content\":\"Bring laptops.\"}"
                        .getBytes(StandardCharsets.UTF_8));
        MockMultipartFile placementNews = new MockMultipartFile("metadata", "", "application/json",
                "{\"title\":\"Hiring Alert\",\"category\":\"PLACEMENT_NEWS\",\"summary\":\"Drive\",\"content\":\"Not allowed for faculty.\"}"
                        .getBytes(StandardCharsets.UTF_8));

        mockMvc.perform(multipart("/api/faculty/announcements").file(academicNews)
                        .header("Authorization", "Bearer " + facultyToken))
                .andExpect(status().isCreated());

        mockMvc.perform(multipart("/api/faculty/announcements").file(placementNews)
                        .header("Authorization", "Bearer " + facultyToken))
                .andExpect(status().isForbidden());

        // Admin deactivates student -> login rejected
        mockMvc.perform(patch("/api/admin/users/" + studentUserId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\":false}"))
                .andExpect(status().isNoContent());

        mockMvc.perform(post("/api/auth/student/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"riya@college.edu\",\"password\":\"NewPass@456\"}"))
                .andExpect(status().isUnauthorized());

        // Admin platform analytics
        mockMvc.perform(get("/api/admin/analytics")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalStudents").value(1))
                .andExpect(jsonPath("$.activeStudents").value(0))
                .andExpect(jsonPath("$.totalFaculty").value(1))
                .andExpect(jsonPath("$.totalStudyNotes").value(1));
    }
}
