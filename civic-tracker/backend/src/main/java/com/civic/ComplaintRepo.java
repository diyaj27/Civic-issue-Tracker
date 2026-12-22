package com.civic;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface ComplaintRepo extends JpaRepository<Complaint, Long> {
    List<Complaint> findAllByOrderByIdDesc();
    List<Complaint> findByUserIdOrderByIdDesc(Long userId);
    List<Complaint> findByCategoryAndStatusNotAndLatitudeBetweenAndLongitudeBetween(
        String category, String status, double lat1, double lat2, double lng1, double lng2);
}
