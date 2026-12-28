package com.nutriharvest.repository;

import com.nutriharvest.entity.HomepageBanner;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface HomepageBannerRepository extends JpaRepository<HomepageBanner, UUID> {
    List<HomepageBanner> findByActiveTrueOrderByDisplayOrderAsc();
    List<HomepageBanner> findAllByOrderByDisplayOrderAsc();
}
