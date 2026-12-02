package com.hotelmaitri.restaurant.repository;

import com.hotelmaitri.restaurant.domain.entity.LoyaltyAccount;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface LoyaltyAccountRepository extends JpaRepository<LoyaltyAccount, Long> {
    Optional<LoyaltyAccount> findByPhone(String phone);
}
