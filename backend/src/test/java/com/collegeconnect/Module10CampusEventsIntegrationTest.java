package com.collegeconnect;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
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
class Module10CampusEventsIntegrationTest {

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
    void campusEventsCapacityRsvpAndRosterPrivacyEndToEnd() throws Exception {
        String adminToken = loginAdmin();

        long deptId = objectMapper.readTree(mockMvc.perform(post("/api/admin/academics/departments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"CIVIL\",\"name\":\"Civil Engineering\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        long semId = objectMapper.readTree(mockMvc.perform(post("/api/admin/academics/semesters")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"number\":3,\"label\":\"Semester 3\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        String student1 = registerStudent("Aarav Shah", "aarav@college.edu", "CE26B001", deptId, semId);
        String student2 = registerStudent("Diya Menon", "diya@college.edu", "CE26B002", deptId, semId);

        String eventDate = LocalDate.now().plusDays(5).toString();
        long eventId = objectMapper.readTree(mockMvc.perform(post("/api/admin/events")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format(
                                "{\"title\":\"Robotics Hands-On Lab\",\"category\":\"WORKSHOP\",\"organizer\":\"Robotics Club\","
                                        + "\"description\":\"Build an autonomous line follower.\",\"venue\":\"Innovation Lab\","
                                        + "\"eventDate\":\"%s\",\"startTime\":\"14:00\",\"endTime\":\"17:00\",\"maxSeats\":1,\"featured\":true}",
                                eventDate)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.seatsRemaining").value(1))
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        // Student 1 reserves the single seat
        mockMvc.perform(post("/api/events/" + eventId + "/register")
                        .header("Authorization", "Bearer " + student1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"note\":\"Excited!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.registeredCount").value(1))
                .andExpect(jsonPath("$.seatsRemaining").value(0))
                .andExpect(jsonPath("$.registeredByMe").value(true));

        // Student 2 cannot register while full
        mockMvc.perform(post("/api/events/" + eventId + "/register")
                        .header("Authorization", "Bearer " + student2)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isConflict());

        // Student 1 cancels, Student 2 takes the seat
        mockMvc.perform(delete("/api/events/" + eventId + "/register")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.seatsRemaining").value(1));

        mockMvc.perform(post("/api/events/" + eventId + "/register")
                        .header("Authorization", "Bearer " + student2)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.registeredCount").value(1));

        // Privacy: Student cannot view attendee roster, Admin can
        mockMvc.perform(get("/api/admin/events/" + eventId + "/registrations")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/events/" + eventId + "/registrations")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].studentName").value("Diya Menon"));
    }
}
