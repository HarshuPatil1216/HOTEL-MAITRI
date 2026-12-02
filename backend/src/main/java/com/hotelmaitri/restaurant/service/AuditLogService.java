package com.hotelmaitri.restaurant.service;

import com.hotelmaitri.restaurant.domain.entity.StaffActivity;
import com.hotelmaitri.restaurant.domain.entity.User;
import com.hotelmaitri.restaurant.repository.StaffActivityRepository;
import com.hotelmaitri.restaurant.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditLogService {

    private final StaffActivityRepository activityRepository;
    private final UserRepository userRepository;

    public AuditLogService(StaffActivityRepository activityRepository, UserRepository userRepository) {
        this.activityRepository = activityRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void log(String username, String actionType, String entityType, String entityId, String details) {
        StaffActivity activity = new StaffActivity();
        User user = username != null ? userRepository.findByUsernameIgnoreCase(username).orElse(null) : null;
        activity.setUser(user);
        activity.setUsername(username != null ? username : "SYSTEM");
        activity.setActionType(actionType);
        activity.setEntityType(entityType);
        activity.setEntityId(entityId);
        activity.setDetails(details);
        activityRepository.save(activity);
    }
}
