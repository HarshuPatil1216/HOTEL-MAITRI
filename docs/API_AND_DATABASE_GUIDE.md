# API & Database Architecture Reference — Hotel Maitri

## 1. Repository Structure

```
HOTEL MAITRI/
├── backend/
│   ├── Dockerfile
│   ├── pom.xml
│   ├── .env.example
│   └── src/
│       ├── main/java/com/hotelmaitri/restaurant/
│       │   ├── config/          # WebSocketConfig, OpenApiConfig, DataInitializer
│       │   ├── controller/      # Auth, Public QR, Chef KDS, Waiter, Manager REST APIs
│       │   ├── domain/entity/   # 16 JPA entities (BigDecimal financials, audit logs)
│       │   ├── domain/enums/    # RoleName, TableStatus, OrderStatus, PaymentMethod, etc.
│       │   ├── dto/             # Validated Java 21 record DTOs
│       │   ├── exception/       # GlobalExceptionHandler & business exceptions
│       │   ├── repository/      # Spring Data JPA + Pessimistic table locking
│       │   ├── security/        # JwtService, JwtAuthenticationFilter, RateLimitFilter, SecurityConfig
│       │   └── service/         # Business logic, Billing, Analytics, PDF/Excel exports, QR, Cloudinary
│       └── main/resources/
│           ├── application.yml
│           ├── application-prod.yml
│           ├── application-dev.yml
│           └── db/migration/    # V1__init_schema.sql, V2__seed_initial_data.sql
├── frontend/
│   ├── package.json
│   ├── vercel.json / netlify.toml
│   ├── .env.example
│   └── src/
│       ├── components/          # ProtectedRoute, VegBadge
│       ├── context/             # AuthContext, ToastContext
│       ├── lib/                 # api.ts (env-driven), websocket.ts (STOMP/SockJS), format.ts (TTS/chime)
│       ├── pages/               # Landing, Login (Password + Waiter PIN), CustomerMenu, ChefKDS, WaiterPOS
│       │   └── manager/         # Overview, Tables & QR, Orders, Billing, Menu, Analytics/Reports, Operations
│       └── types/               # TypeScript interfaces matching backend DTOs
├── docs/                        # Cloud Deployment, API & Database Guides
├── render.yaml                  # Render Cloud Blueprint
└── docker-compose.yml           # Optional staging container stack
```

---

## 2. Database Schema (16 PostgreSQL Tables via Flyway)

1. `roles` — `MANAGER`, `CHEF`, `WAITER`
2. `users` — Staff accounts (`password_hash` BCrypt, optional `pin_hash` for Waiter PIN login, `role_id` FK, `active`)
3. `restaurant_settings` — Restaurant branding, GST %, GSTIN, UPI ID, currency, theme
4. `restaurant_tables` — Table number, display name, capacity, unique `qr_token`, `status` (`AVAILABLE` / `OCCUPIED`)
5. `table_sessions` — Tracks one dining visit per customer group (`ACTIVE` -> `CLOSED`), preventing old/new orders from mixing
6. `menu_categories` — Food categories with sort order
7. `menu_items` — Food items (`price` `NUMERIC(12,2)`, `image_url`, `dietary_type`, `available`, `featured`)
8. `offers` — Percentage, Flat, or BOGO discounts with start/end validity
9. `orders` — `order_number`, `table_id`, `session_id`, `source` (`QR`/`WAITER`), `status`, `subtotal_amount`, `idempotency_key`
10. `order_items` — Snapshot of item name & unit price at order time (`line_total` `NUMERIC(12,2)`)
11. `bills` — One combined bill per `session_id` (`subtotal`, `discount_amount`, `gst_percentage`, `gst_amount`, `grand_total`, `payment_status`, `bill_status`)
12. `bill_items` — Line items consolidated across all orders in the session
13. `payments` — Payment records (`CASH`, `UPI`, `CARD`, `OTHER`, `gateway_status` distinguishing `MANUAL_RECORDED` vs future gateway)
14. `feedback` — Customer 1–5 ratings (food, service, overall) + comment linked to session & table
15. `staff_activity` — Immutable audit trail of logins, orders, billing, menu & settings changes
16. `loyalty_accounts` — Future-ready customer points & visit tracker keyed by phone number

---

## 3. REST & WebSocket API Endpoints

Swagger UI is available on the backend at `/swagger-ui.html`.

### Public / Customer QR Endpoints (Rate Limited)
- `GET /api/health` — Service health check
- `GET /api/public/restaurant` — Public restaurant branding & hours
- `GET /api/public/menu/{qrToken}` — Menu + active offers + **only that table's active session orders & bill**
- `POST /api/public/orders` — Place QR order (server-side price calculation + idempotency key + auto `OCCUPIED`)
- `POST /api/public/feedback` — Submit dining feedback for the active table session

### Authentication
- `POST /api/auth/login` — Username + password -> JWT
- `POST /api/auth/pin-login` — Waiter username + PIN -> JWT
- `GET /api/auth/me` — Current authenticated profile

### Chef Kitchen Display (`ROLE_CHEF` or `ROLE_MANAGER`)
- `GET /api/chef/orders` — Active kitchen queue (`NEW`, `ACCEPTED`, `PREPARING`, `READY`)
- `PATCH /api/chef/orders/{orderId}/status` — Update order status

### Waiter Tablet POS (`ROLE_WAITER` or `ROLE_MANAGER`)
- `GET /api/waiter/tables` — Floor table grid & status
- `GET /api/waiter/menu` — Active menu for fast entry
- `GET /api/waiter/orders` — Active session orders
- `POST /api/waiter/orders` — Place waiter order
- `PATCH /api/waiter/orders/{orderId}/serve` — Mark `READY` order as `SERVED`

### Manager Suite (`ROLE_MANAGER` only)
- **Tables & QR**: `GET/POST /api/manager/tables`, `PUT /api/manager/tables/{id}`, `POST /api/manager/tables/{id}/regenerate-qr`, `GET /api/manager/tables/{id}/qr` (PNG)
- **Menu**: `GET/POST/PUT/DELETE /api/manager/categories`, `GET/POST/PUT/DELETE /api/manager/menu-items`, `PATCH /api/manager/menu-items/{id}/availability`, `POST /api/manager/menu-items/upload-image`
- **Orders**: `GET /api/manager/orders/recent`, `GET /api/manager/orders/active`, `PATCH /api/manager/orders/{id}/status`
- **Billing & Payments**: `GET /api/manager/bills`, `POST /api/manager/bills/generate`, `POST /api/manager/bills/{id}/payments`, `POST /api/manager/bills/{id}/close`, `GET /api/manager/bills/{id}/pdf`
- **Analytics & Reports**: `GET /api/manager/analytics/summary`, `GET /api/manager/analytics/full`, `GET /api/manager/reports/export` (PDF & Excel `.xlsx`)
- **Operations**: `GET/POST/PUT/DELETE /api/manager/staff`, `GET /api/manager/activity`, `GET/POST/PUT/DELETE /api/manager/offers`, `GET /api/manager/feedback`, `GET/PUT /api/manager/settings`

### Real-Time WebSocket (STOMP over SockJS at `/ws`)
- `/topic/kds` — Kitchen Display live tickets + TTS announcement string
- `/topic/waiter` — Waiter floor updates + Food Ready alerts
- `/topic/manager` — Live overview, table, and billing updates
- `/topic/table/{qrToken}` — Table-scoped customer live order status tracker
