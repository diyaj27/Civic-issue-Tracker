package com.civic;
import jakarta.persistence.*;
import java.time.LocalDateTime;
@Entity @Table(name = "complaints")
public class Complaint {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    public String title;
    @Column(length = 2000) public String description;
    public String category, department, priority = "MEDIUM";
    public String status = "PENDING"; // PENDING, ACCEPTED, IN_PROGRESS, COMPLETED, REJECTED
    public double latitude, longitude;
    public String imagePath;
    public int upvotes = 0; // extra duplicate reports merged into this complaint
    public Long userId;
    public String userName, userEmail;
    @Column(length = 2000) public String adminResponse;
    public LocalDateTime createdAt = LocalDateTime.now(), respondedAt;
}
