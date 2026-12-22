package com.civic;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.servlet.config.annotation.*;
import java.nio.file.Path;
@SpringBootApplication
public class CivicApplication implements WebMvcConfigurer {
    @Value("${app.upload-dir}") String dir;
    public static void main(String[] a) { SpringApplication.run(CivicApplication.class, a); }

    @Override public void addResourceHandlers(ResourceHandlerRegistry r) {
        r.addResourceHandler("/uploads/**").addResourceLocations(Path.of(dir).toAbsolutePath().toUri().toString() + "/");
    }

    // creates the default admin account on first start
    @Bean CommandLineRunner seed(UserRepo repo, PasswordEncoder enc) {
        return x -> {
            if (repo.findByEmail("admin@civic.com").isEmpty()) {
                AppUser u = new AppUser(); u.name = "Administrator"; u.email = "admin@civic.com";
                u.password = enc.encode("admin123"); u.role = "ADMIN"; repo.save(u);
            }
        };
    }
}
