package com.civic;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.util.*;
@RestController @RequestMapping("/api")
public class ApiController {
    static final List<String> STATUSES = List.of("PENDING", "ACCEPTED", "IN_PROGRESS", "COMPLETED", "REJECTED");
    static final Map<String, String> DEPT = Map.of("POTHOLE", "Roads Department", "GARBAGE", "Sanitation Department",
        "WATER_LEAK", "Water Supply Department", "STREETLIGHT", "Electricity Department", "DRAINAGE", "Drainage Department");
    final UserRepo users; final ComplaintRepo complaints; final PasswordEncoder enc; final Jwt jwt;
    @Value("${app.upload-dir}") String uploadDir;
    ApiController(UserRepo u, ComplaintRepo c, PasswordEncoder e, Jwt j) { users = u; complaints = c; enc = e; jwt = j; }
    static ResponseStatusException bad(String m) { return new ResponseStatusException(HttpStatus.BAD_REQUEST, m); }

    // ---------- auth ----------
    @PostMapping("/auth/register")
    Map<String, String> register(@RequestBody Map<String, String> b) {
        String email = b.getOrDefault("email", "").trim().toLowerCase(), name = b.getOrDefault("name", "").trim();
        if (!email.matches("^\\S+@\\S+\\.\\S+$")) throw bad("Enter a valid email address");
        if (name.length() < 2) throw bad("Enter your full name");
        if (b.getOrDefault("password", "").length() < 6) throw bad("Password must be at least 6 characters");
        if (users.findByEmail(email).isPresent()) throw bad("This email is already registered");
        AppUser u = new AppUser(); u.name = name; u.email = email; u.password = enc.encode(b.get("password"));
        users.save(u);
        return Map.of("message", "Registration successful");
    }
    @PostMapping("/auth/login")
    Map<String, Object> login(@RequestBody Map<String, String> b) {
        AppUser u = users.findByEmail(b.getOrDefault("email", "").trim().toLowerCase()).orElse(null);
        if (u == null || !enc.matches(b.getOrDefault("password", ""), u.password))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Wrong email or password");
        return Map.of("token", jwt.make(u), "name", u.name, "role", u.role);
    }

    // ---------- public stats for the home page ----------
    @GetMapping("/stats")
    Map<String, Object> stats() {
        List<Complaint> all = complaints.findAll();
        long done = all.stream().filter(c -> c.status.equals("COMPLETED")).count();
        long active = all.stream().filter(c -> c.status.equals("ACCEPTED") || c.status.equals("IN_PROGRESS")).count();
        long citizens = users.findAll().stream().filter(u -> "CITIZEN".equals(u.role)).count();
        return Map.of("total", all.size(), "resolved", done, "active", active, "citizens", citizens);
    }

    // ---------- citizen ----------
    @GetMapping("/complaints/mine")
    List<Complaint> mine(Authentication a) { return complaints.findByUserIdOrderByIdDesc(me(a).id); }

    @PostMapping("/complaints")
    Map<String, Object> create(@RequestParam String title, @RequestParam String description, @RequestParam String category,
                               @RequestParam(defaultValue = "MEDIUM") String priority,
                               @RequestParam double lat, @RequestParam double lng,
                               @RequestParam(required = false) MultipartFile photo, Authentication a) throws IOException {
        if (title.trim().length() < 5) throw bad("Title must be at least 5 characters");
        if (description.trim().length() < 10) throw bad("Description must be at least 10 characters");
        if (!DEPT.containsKey(category) && !category.equals("OTHER")) throw bad("Invalid category");
        if (!List.of("LOW", "MEDIUM", "HIGH").contains(priority)) throw bad("Invalid priority");
        if (Math.abs(lat) > 90 || Math.abs(lng) > 180) throw bad("Invalid location");
        boolean hasPhoto = photo != null && !photo.isEmpty();
        if (hasPhoto && (photo.getContentType() == null || !photo.getContentType().startsWith("image/")))
            throw bad("Only image files are allowed");

        // duplicate check: same category, still open, within 50 m -> merge into the existing complaint
        double d = 0.0005;
        for (Complaint c : complaints.findByCategoryAndStatusNotAndLatitudeBetweenAndLongitudeBetween(
                category, "COMPLETED", lat - d, lat + d, lng - d, lng + d)) {
            if (!c.status.equals("REJECTED") && meters(lat, lng, c.latitude, c.longitude) <= 50) {
                c.upvotes++; complaints.save(c);
                return Map.of("duplicate", true, "message", "A similar complaint was already reported within 50 m (status: "
                    + c.status + "). Your report was added to it as extra support instead of creating a duplicate.");
            }
        }
        AppUser u = me(a);
        Complaint c = new Complaint();
        c.title = title.trim(); c.description = description.trim(); c.category = category; c.priority = priority;
        c.latitude = lat; c.longitude = lng; c.userId = u.id; c.userName = u.name; c.userEmail = u.email;
        c.department = DEPT.getOrDefault(category, "General Administration");
        if (hasPhoto) {
            String orig = Optional.ofNullable(photo.getOriginalFilename()).orElse("");
            String ext = orig.contains(".") ? orig.substring(orig.lastIndexOf('.')).replaceAll("[^A-Za-z0-9.]", "") : "";
            String name = UUID.randomUUID() + ext;
            Files.createDirectories(Path.of(uploadDir));
            photo.transferTo(Path.of(uploadDir).toAbsolutePath().resolve(name));
            c.imagePath = "/uploads/" + name;
        }
        complaints.save(c);
        return Map.of("duplicate", false, "message", "Complaint submitted and assigned to the " + c.department + ".", "complaint", c);
    }

    // ---------- admin ----------
    @GetMapping("/admin/complaints")
    List<Complaint> adminAll() { return complaints.findAllByOrderByIdDesc(); }

    @PatchMapping("/admin/complaints/{id}")
    Complaint update(@PathVariable Long id, @RequestBody Map<String, String> b) {
        String s = b.get("status"), resp = b.getOrDefault("response", "").trim();
        if (!STATUSES.contains(s)) throw bad("Invalid status");
        if (resp.length() > 2000) throw bad("Response is too long");
        Complaint c = complaints.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Complaint not found"));
        c.status = s; c.adminResponse = resp.isEmpty() ? null : resp; c.respondedAt = LocalDateTime.now();
        return complaints.save(c);
    }

    AppUser me(Authentication a) { return users.findByEmail(a.getName()).orElseThrow(); }
    static double meters(double la1, double lo1, double la2, double lo2) {
        double R = 6371000, p1 = Math.toRadians(la1), p2 = Math.toRadians(la2);
        double dp = p2 - p1, dl = Math.toRadians(lo2 - lo1);
        double h = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
        return 2 * R * Math.asin(Math.sqrt(h));
    }
}
