package com.hotelmaitri.restaurant.domain.entity;

import com.hotelmaitri.restaurant.domain.enums.SessionStatus;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "table_sessions")
public class TableSession {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "table_id", nullable = false)
    private RestaurantTable table;

    @Column(name = "session_code", nullable = false, unique = true, length = 64)
    private String sessionCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SessionStatus status = SessionStatus.ACTIVE;

    @Column(name = "opened_at", nullable = false, updatable = false)
    private Instant openedAt = Instant.now();

    @Column(name = "closed_at")
    private Instant closedAt;

    @Column(name = "opened_by", length = 80)
    private String openedBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "closed_by_user_id")
    private User closedByUser;

    @Column(name = "loyalty_customer_phone", length = 25)
    private String loyaltyCustomerPhone;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public RestaurantTable getTable() { return table; }
    public void setTable(RestaurantTable table) { this.table = table; }
    public String getSessionCode() { return sessionCode; }
    public void setSessionCode(String sessionCode) { this.sessionCode = sessionCode; }
    public SessionStatus getStatus() { return status; }
    public void setStatus(SessionStatus status) { this.status = status; }
    public Instant getOpenedAt() { return openedAt; }
    public void setOpenedAt(Instant openedAt) { this.openedAt = openedAt; }
    public Instant getClosedAt() { return closedAt; }
    public void setClosedAt(Instant closedAt) { this.closedAt = closedAt; }
    public String getOpenedBy() { return openedBy; }
    public void setOpenedBy(String openedBy) { this.openedBy = openedBy; }
    public User getClosedByUser() { return closedByUser; }
    public void setClosedByUser(User closedByUser) { this.closedByUser = closedByUser; }
    public String getLoyaltyCustomerPhone() { return loyaltyCustomerPhone; }
    public void setLoyaltyCustomerPhone(String loyaltyCustomerPhone) { this.loyaltyCustomerPhone = loyaltyCustomerPhone; }
}
