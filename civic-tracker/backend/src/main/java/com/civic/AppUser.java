package com.civic;
import jakarta.persistence.*;
@Entity @Table(name = "users")
public class AppUser {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    public String name;
    @Column(unique = true) public String email;
    @com.fasterxml.jackson.annotation.JsonIgnore public String password;
    public String role = "CITIZEN"; // CITIZEN or ADMIN
}
