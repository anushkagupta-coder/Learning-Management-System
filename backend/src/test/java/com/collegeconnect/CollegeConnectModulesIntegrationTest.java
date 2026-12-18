package com.collegeconnect;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.collegeconnect.academics.AcademicYearRepository;
import com.collegeconnect.academics.DepartmentRepository;
import com.collegeconnect.academics.SemesterRepository;
import com.collegeconnect.academics.SubjectRepository;
import com.collegeconnect.auth.UserRepository;
import com.collegeconnect.questionpapers.PaperCategoryRepository;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CollegeConnectModulesIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private DepartmentRepository departmentRepository;
    @Autowired private SemesterRepository semesterRepository;
    @Autowired private SubjectRepository subjectRepository;
    @Autowired private AcademicYearRepository academicYearRepository;
    @Autowired private PaperCategoryRepository categoryRepository;

    private String extractToken(MvcResult res) throws Exception {
        String json = res.getResponse().getContentAsString();
        int start = json.indexOf("\"token\":\"") + 9;
        int end = json.indexOf("\"", start);
        return json.substring(start, end);
    }

    private long extractId(MvcResult res) throws Exception {
        String json = res.getResponse().getContentAsString();
        int idx = json.indexOf("\"id\":");
        int start = idx + 5;
        int end = start;
        while (end < json.length() && Character.isDigit(json.charAt(end))) {
            end++;
        }
        return Long.parseLong(json.substring(start, end));
    }

    private String loginAdmin() throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"test-admin@college.edu\",\"password\":\"TestAdminPassword@2026\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return extractToken(res);
    }

    private String registerStudent(String name, String email, String roll, Long deptId, Long semId) throws Exception {
        String payload = String.format(
                "{\"fullName\":\"%s\",\"email\":\"%s\",\"password\":\"StudentPass@123\","
                        + "\"rollNumber\":\"%s\",\"departmentId\":%s,\"semesterId\":%s}",
                name, email, roll, deptId, semId);
        MvcResult res = mockMvc.perform(post("/api/auth/student/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andReturn();
        return extractToken(res);
    }

    @Test
    void noDummyDataIsSeededAtStartup() {
        // Only the configured bootstrap admin exists initially; no dummy students, departments, or papers
        assertThat(userRepository.count()).isEqualTo(1);
        assertThat(departmentRepository.count()).isZero();
        assertThat(subjectRepository.count()).isZero();
    }

    @Test
    void endToEndAdminSetupModule1AndModule2WithPrivacyAndRbac() throws Exception {
        // Unauthenticated blocked
        mockMvc.perform(get("/api/papers")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/calendar/events")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/timetable")).andExpect(status().isUnauthorized());

        String adminToken = loginAdmin();

        // Admin cannot login via student portal
        mockMvc.perform(post("/api/auth/student/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"test-admin@college.edu\",\"password\":\"TestAdminPassword@2026\"}"))
                .andExpect(status().isForbidden());

        // Admin creates academic catalog dynamically
        long deptId = extractId(mockMvc.perform(post("/api/admin/academics/departments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"CSE\",\"name\":\"Computer Science\"}"))
                .andExpect(status().isCreated())
                .andReturn());

        long semId = extractId(mockMvc.perform(post("/api/admin/academics/semesters")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"number\":5,\"label\":\"Semester 5\"}"))
                .andExpect(status().isCreated())
                .andReturn());

        long subId = extractId(mockMvc.perform(post("/api/admin/academics/subjects")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format(
                                "{\"code\":\"CS501\",\"name\":\"Operating Systems\",\"departmentId\":%d,\"semesterId\":%d,\"credits\":4}",
                                deptId, semId)))
                .andExpect(status().isCreated())
                .andReturn());

        long yearId = extractId(mockMvc.perform(post("/api/admin/academics/years")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"yearLabel\":\"2025-26\",\"startYear\":2025,\"endYear\":2026}"))
                .andExpect(status().isCreated())
                .andReturn());

        long catId = extractId(mockMvc.perform(post("/api/admin/academics/paper-categories")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"END_SEM\",\"name\":\"End Semester\"}"))
                .andExpect(status().isCreated())
                .andReturn());

        // Register two students
        String student1 = registerStudent("Student One", "s1@college.edu", "CS25B001", deptId, semId);
        String student2 = registerStudent("Student Two", "s2@college.edu", "CS25B002", deptId, semId);

        // Student cannot login via admin portal or call admin APIs
        mockMvc.perform(post("/api/auth/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"s1@college.edu\",\"password\":\"StudentPass@123\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/calendar/events")
                        .header("Authorization", "Bearer " + student1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Hack\",\"eventType\":\"HOLIDAY\",\"eventDate\":\"2026-12-25\"}"))
                .andExpect(status().isForbidden());

        // Admin rejects non-PDF upload and accepts real PDF upload (Module 1)
        String metaJson = String.format(
                "{\"title\":\"OS End-Sem 2026\",\"description\":\"Scheduling & Memory\",\"departmentId\":%d,"
                        + "\"semesterId\":%d,\"subjectId\":%d,\"academicYearId\":%d,\"categoryId\":%d,\"examSession\":\"May 2026\"}",
                deptId, semId, subId, yearId, catId);
        MockMultipartFile metaPart = new MockMultipartFile("metadata", "", "application/json",
                metaJson.getBytes(StandardCharsets.UTF_8));
        MockMultipartFile fakePdf = new MockMultipartFile("file", "bad.pdf", "application/pdf",
                "NOT_PDF".getBytes(StandardCharsets.UTF_8));

        mockMvc.perform(multipart("/api/admin/papers").file(metaPart).file(fakePdf)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());

        MockMultipartFile realPdf = new MockMultipartFile("file", "os2026.pdf", "application/pdf",
                TestPdfFactory.createMinimalPdf("OS End-Sem 2026"));
        long paperId = extractId(mockMvc.perform(multipart("/api/admin/papers").file(metaPart).file(realPdf)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isCreated())
                .andReturn());

        // Student 1 bookmarks, Student 2 must not see it
        mockMvc.perform(post("/api/papers/" + paperId + "/bookmark")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/papers").param("bookmarkedOnly", "true")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(get("/api/papers").param("bookmarkedOnly", "true")
                        .header("Authorization", "Bearer " + student2))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        // Preview & download PDF
        mockMvc.perform(get("/api/papers/" + paperId + "/preview")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF));
        mockMvc.perform(get("/api/papers/" + paperId + "/download")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", org.hamcrest.Matchers.containsString("attachment")));

        // Module 2: Admin publishes Calendar Event (upcoming reminder)
        String eventDate = LocalDate.now().plusDays(2).toString();
        long eventId = extractId(mockMvc.perform(post("/api/admin/calendar/events")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format(
                                "{\"title\":\"OS Mid-Sem Exam\",\"eventType\":\"EXAM\",\"eventDate\":\"%s\","
                                        + "\"startTime\":\"10:00\",\"endTime\":\"12:00\",\"location\":\"Exam Hall A\","
                                        + "\"departmentId\":%d,\"semesterId\":%d}",
                                eventDate, deptId, semId)))
                .andExpect(status().isCreated())
                .andReturn());

        mockMvc.perform(get("/api/calendar/reminders").param("days", "7")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("OS Mid-Sem Exam"));

        // Module 2: Admin creates Timetable Slot and updates status to RESCHEDULED
        long slotId = extractId(mockMvc.perform(post("/api/admin/timetable")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format(
                                "{\"departmentId\":%d,\"semesterId\":%d,\"subjectId\":%d,"
                                        + "\"dayOfWeek\":\"MONDAY\",\"startTime\":\"09:00\",\"endTime\":\"10:00\","
                                        + "\"facultyName\":\"Dr. Verma\",\"classroom\":\"LH-101\"}",
                                deptId, semId, subId)))
                .andExpect(status().isCreated())
                .andReturn());

        mockMvc.perform(patch("/api/admin/timetable/" + slotId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"RESCHEDULED\",\"statusNote\":\"Moved to Lab 2\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESCHEDULED"));

        mockMvc.perform(get("/api/timetable")
                        .header("Authorization", "Bearer " + student1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].subjectCode").value("CS501"))
                .andExpect(jsonPath("$[0].statusNote").value("Moved to Lab 2"));

        // Cleanup delete & verify audit logs
        mockMvc.perform(delete("/api/admin/calendar/events/" + eventId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/admin/audit-logs")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].action").value("CALENDAR_EVENT_DELETED"));
    }
}
