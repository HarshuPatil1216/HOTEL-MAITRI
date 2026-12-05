package com.hotelmaitri.restaurant;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SmartRestaurantIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String login(String username, String password) throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of("username", username, "password", password));
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }

    private String pinLogin(String username, String pin) throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of("username", username, "pin", pin));
        MvcResult res = mockMvc.perform(post("/api/auth/pin-login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void fullRestaurantLifecycleAndSecurityRules() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.database").value("UP"));

        String managerToken = login("manager", "TestManager@123");
        String chefToken = login("chef", "TestChef@123");
        String waiterToken = pinLogin("waiter", "4321");

        // 1. Role-based authorization checks
        mockMvc.perform(get("/api/manager/bills").header("Authorization", "Bearer " + chefToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/manager/settings").header("Authorization", "Bearer " + waiterToken))
                .andExpect(status().isForbidden());

        // 2. Fetch Table 1 QR token via Manager and verify initial AVAILABLE state
        MvcResult tablesRes = mockMvc.perform(get("/api/manager/tables")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode tables = objectMapper.readTree(tablesRes.getResponse().getContentAsString());
        JsonNode table1 = tables.get(0);
        long table1Id = table1.get("id").asLong();
        String qrToken1 = table1.get("qrToken").asText();
        assertThat(table1.get("status").asText()).isEqualTo("AVAILABLE");

        // 3. Customer loads QR Menu & verifies official 130-item catalog + Half/Full items
        MvcResult menuRes = mockMvc.perform(get("/api/public/menu/" + qrToken1))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode menuPayload = objectMapper.readTree(menuRes.getResponse().getContentAsString());
        java.util.List<JsonNode> availableItems = new java.util.ArrayList<>();
        JsonNode muttonHandiItem = null;
        JsonNode muttonHydHandiItem = null;
        JsonNode thumsUpItem = null;
        for (JsonNode it : menuPayload.get("items")) {
            if (it.get("available").asBoolean()) {
                availableItems.add(it);
                String nm = it.get("name").asText();
                if ("Mutton Handi Gravy".equals(nm)) {
                    muttonHandiItem = it;
                } else if ("Mutton Hyderabadi Handi".equals(nm)) {
                    muttonHydHandiItem = it;
                } else if ("Thums Up".equals(nm)) {
                    thumsUpItem = it;
                }
            }
        }
        assertThat(availableItems.size()).isEqualTo(130);
        assertThat(muttonHandiItem).isNotNull();
        assertThat(muttonHandiItem.get("halfPrice").decimalValue()).isEqualByComparingTo("570.00");
        assertThat(muttonHandiItem.get("price").decimalValue()).isEqualByComparingTo("1000.00");
        assertThat(muttonHydHandiItem).isNotNull();
        assertThat(muttonHydHandiItem.get("halfPrice").decimalValue()).isEqualByComparingTo("560.00");
        assertThat(muttonHydHandiItem.get("price").decimalValue()).isEqualByComparingTo("1100.00");
        assertThat(thumsUpItem).isNotNull();
        assertThat(thumsUpItem.get("halfPrice").decimalValue()).isEqualByComparingTo("25.00");
        assertThat(thumsUpItem.get("price").decimalValue()).isEqualByComparingTo("50.00");
        assertThat(thumsUpItem.get("halfOptionLabel").asText()).isEqualTo("Option 1");
        assertThat(thumsUpItem.get("fullOptionLabel").asText()).isEqualTo("Option 2");
        assertThat(menuPayload.get("restaurant").get("upiId").asText()).isEqualTo("adityaburkul47-1@okhdfcbank");

        long firstItemId = availableItems.get(0).get("id").asLong();
        long secondItemId = muttonHandiItem.get("id").asLong();

        // 4. Customer places first QR order -> Table becomes OCCUPIED
        String order1Body = objectMapper.writeValueAsString(java.util.Map.of(
                "qrToken", qrToken1,
                "idempotencyKey", "idem-test-001",
                "specialInstructions", "Less spicy please",
                "items", java.util.List.of(java.util.Map.of("menuItemId", firstItemId, "quantity", 2))
        ));
        MvcResult order1Res = mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(order1Body))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode order1 = objectMapper.readTree(order1Res.getResponse().getContentAsString());
        long session1Id = order1.get("sessionId").asLong();
        long order1Id = order1.get("id").asLong();

        // Duplicate idempotency key returns same order without duplicating
        MvcResult dupRes = mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(order1Body))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(objectMapper.readTree(dupRes.getResponse().getContentAsString()).get("id").asLong())
                .isEqualTo(order1Id);

        // 5. Waiter places second order for same table with HALF portion -> joins SAME session & uses halfPrice
        String waiterOrderBody = objectMapper.writeValueAsString(java.util.Map.of(
                "tableId", table1Id,
                "items", java.util.List.of(java.util.Map.of("menuItemId", secondItemId, "quantity", 1, "portion", "HALF"))
        ));
        MvcResult order2Res = mockMvc.perform(post("/api/waiter/orders")
                        .header("Authorization", "Bearer " + waiterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(waiterOrderBody))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode order2 = objectMapper.readTree(order2Res.getResponse().getContentAsString());
        assertThat(order2.get("sessionId").asLong()).isEqualTo(session1Id);
        assertThat(order2.get("subtotalAmount").decimalValue()).isEqualByComparingTo("570.00");
        assertThat(order2.get("items").get(0).get("itemName").asText()).isEqualTo("Mutton Handi Gravy (Half)");

        long order2Id = order2.get("id").asLong();

        // 6. Chef progresses order1: NEW -> ACCEPTED -> PREPARING -> READY, then Waiter marks SERVED
        //    AND Chef marks order2 directly COMPLETED (no Waiter confirmation required!)
        mockMvc.perform(patch("/api/chef/orders/" + order1Id + "/status")
                        .header("Authorization", "Bearer " + chefToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"ACCEPTED\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(patch("/api/chef/orders/" + order1Id + "/status")
                        .header("Authorization", "Bearer " + chefToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PREPARING\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(patch("/api/chef/orders/" + order1Id + "/status")
                        .header("Authorization", "Bearer " + chefToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"READY\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(patch("/api/waiter/orders/" + order1Id + "/serve")
                        .header("Authorization", "Bearer " + waiterToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SERVED"));

        mockMvc.perform(patch("/api/chef/orders/" + order2Id + "/status")
                        .header("Authorization", "Bearer " + chefToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"COMPLETED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        // Verify menu edit does NOT alter price on already placed order/bill!
        mockMvc.perform(put("/api/manager/menu-items/" + secondItemId)
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of(
                                "categoryId", muttonHandiItem.get("categoryId").asLong(),
                                "name", "Mutton Handi Gravy",
                                "nameMr", "मटण हंडी ग्रेव्ही",
                                "description", "Updated description",
                                "price", 1200.00,
                                "halfPrice", 650.00,
                                "dietaryType", "NON_VEG",
                                "available", true,
                                "preparationTimeMins", 20,
                                "featured", true
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.halfPrice").value(650.00));

        // 7. Manager generates Combined Bill -> Table must STILL be OCCUPIED & Mutton Handi Half stays 570.00!
        MvcResult billRes = mockMvc.perform(post("/api/manager/bills/generate")
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"sessionId\":" + session1Id + "}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode bill = objectMapper.readTree(billRes.getResponse().getContentAsString());
        long billId = bill.get("id").asLong();
        assertThat(bill.get("items").size()).isEqualTo(2);
        assertThat(bill.get("items").get(1).get("unitPrice").decimalValue()).isEqualByComparingTo("570.00");
        assertThat(bill.get("paymentStatus").asText()).isEqualTo("PENDING");

        // Attempting to close unpaid bill must fail
        mockMvc.perform(post("/api/manager/bills/" + billId + "/close")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isBadRequest());

        // 8. Record full payment & close bill -> Table becomes AVAILABLE
        String payBody = objectMapper.writeValueAsString(java.util.Map.of(
                "amount", bill.get("grandTotal").decimalValue(),
                "paymentMethod", "UPI",
                "referenceNumber", "UPI-REF-9988"
        ));
        mockMvc.perform(post("/api/manager/bills/" + billId + "/payments")
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.payments[0].gatewayStatus").value("MANUAL_RECORDED"));

        mockMvc.perform(post("/api/manager/bills/" + billId + "/close")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.billStatus").value("CLOSED"));

        // Verify Table 1 is AVAILABLE again
        MvcResult afterCloseTables = mockMvc.perform(get("/api/manager/tables")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(objectMapper.readTree(afterCloseTables.getResponse().getContentAsString())
                .get(0).get("status").asText()).isEqualTo("AVAILABLE");

        // 9. Next customer QR menu load has 0 active session orders
        MvcResult nextCustomerMenu = mockMvc.perform(get("/api/public/menu/" + qrToken1))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(objectMapper.readTree(nextCustomerMenu.getResponse().getContentAsString())
                .get("sessionOrders").size()).isZero();

        // 10. Analytics & Reports (PDF + Excel)
        mockMvc.perform(get("/api/manager/analytics/summary")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalOrders").value(2));

        mockMvc.perform(get("/api/manager/analytics/full?range=TODAY")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk());

        byte[] pdfBytes = mockMvc.perform(get("/api/manager/reports/export?reportType=DAILY_SALES&format=PDF")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(pdfBytes.length).isGreaterThan(500);

        byte[] xlsxBytes = mockMvc.perform(get("/api/manager/reports/export?reportType=ORDERS&format=EXCEL")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(xlsxBytes.length).isGreaterThan(500);
    }

    @Test
    void managerMenuOffersFeedbackAndStaffControls() throws Exception {
        String managerToken = login("manager", "TestManager@123");

        // Create bilingual category & dish
        String catRes = mockMvc.perform(post("/api/manager/categories")
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Special Thalis\",\"nameMr\":\"स्पेशल थाळी\",\"description\":\"Royal thalis\",\"descriptionMr\":\"शाही थाळी\",\"mainGroup\":\"VEG\",\"sortOrder\":10,\"active\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nameMr").value("स्पेशल थाळी"))
                .andReturn().getResponse().getContentAsString();
        long catId = objectMapper.readTree(catRes).get("id").asLong();

        String itemRes = mockMvc.perform(post("/api/manager/menu-items")
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of(
                                "categoryId", catId,
                                "name", "Maitri Maharaja Thali",
                                "nameMr", "मैत्री महाराजा थाळी",
                                "description", "Complete festive thali",
                                "descriptionMr", "संपूर्ण सणाची शाही थाळी",
                                "price", 450.00,
                                "dietaryType", "VEG",
                                "available", true,
                                "preparationTimeMins", 20,
                                "featured", true
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nameMr").value("मैत्री महाराजा थाळी"))
                .andReturn().getResponse().getContentAsString();
        long itemId = objectMapper.readTree(itemRes).get("id").asLong();

        // Create active offer
        String now = java.time.Instant.now().minusSeconds(60).toString();
        String end = java.time.Instant.now().plusSeconds(86400).toString();
        mockMvc.perform(post("/api/manager/offers")
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of(
                                "title", "Festival 10% Off",
                                "code", "FEST10",
                                "discountType", "PERCENTAGE",
                                "discountValue", 10.00,
                                "minOrderAmount", 100.00,
                                "startDate", now,
                                "endDate", end,
                                "active", true
                        ))))
                .andExpect(status().isOk());

        // Place order on Table 2 & submit customer feedback
        String tablesBody = mockMvc.perform(get("/api/manager/tables")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String qrToken2 = objectMapper.readTree(tablesBody).get(1).get("qrToken").asText();

        String orderRes = mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of(
                                "qrToken", qrToken2,
                                "items", java.util.List.of(java.util.Map.of("menuItemId", itemId, "quantity", 1))
                        ))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        long session2Id = objectMapper.readTree(orderRes).get("sessionId").asLong();

        mockMvc.perform(post("/api/public/feedback")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of(
                                "qrToken", qrToken2,
                                "foodRating", 5,
                                "serviceRating", 5,
                                "overallRating", 5,
                                "comment", "Superb thali!",
                                "customerName", "Aarav"
                        ))))
                .andExpect(status().isOk());

        // Generate bill with FEST10 offer -> 10% of 450 = 45.00 discount
        String bill2Body = mockMvc.perform(post("/api/manager/bills/generate")
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of(
                                "sessionId", session2Id,
                                "offerCode", "FEST10"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.discountAmount").value(45.00))
                .andExpect(jsonPath("$.upiPaymentUri").isNotEmpty())
                .andReturn().getResponse().getContentAsString();
        JsonNode bill2 = objectMapper.readTree(bill2Body);
        long bill2Id = bill2.get("id").asLong();

        // Customer submits online payment transaction reference -> MUST NOT auto-verify!
        String claimBody = mockMvc.perform(post("/api/public/bills/submit-payment")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of(
                                "qrToken", qrToken2,
                                "amount", bill2.get("grandTotal").decimalValue(),
                                "referenceNumber", "UTR4099887766"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PENDING"))
                .andExpect(jsonPath("$.payments[0].gatewayStatus").value("GATEWAY_PENDING"))
                .andReturn().getResponse().getContentAsString();
        long pendingPaymentId = objectMapper.readTree(claimBody).get("payments").get(0).get("id").asLong();

        // Closing bill before Manager verifies payment must STILL fail
        mockMvc.perform(post("/api/manager/bills/" + bill2Id + "/close")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isBadRequest());

        // Manager verifies & confirms the payment -> paymentStatus becomes PAID -> closeBill succeeds
        mockMvc.perform(post("/api/manager/bills/" + bill2Id + "/payments/" + pendingPaymentId + "/confirm")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.payments[0].gatewayStatus").value("MANUAL_RECORDED"));

        mockMvc.perform(post("/api/manager/bills/" + bill2Id + "/close")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.billStatus").value("CLOSED"));

        // Manager deactivates the custom dish -> Customer menu immediately reflects available=false
        mockMvc.perform(patch("/api/manager/menu-items/" + itemId + "/availability")
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"available\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(false));

        String updatedCustomerMenu = mockMvc.perform(get("/api/public/menu/" + qrToken2))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        boolean deactivatedVisibleAsUnavailable = false;
        for (JsonNode it : objectMapper.readTree(updatedCustomerMenu).get("items")) {
            if (it.get("id").asLong() == itemId) {
                deactivatedVisibleAsUnavailable = !it.get("available").asBoolean();
                break;
            }
        }
        assertThat(deactivatedVisibleAsUnavailable).isTrue();

        // Verify Cold Drink Option 1/Option 2 ordering + Manager editing option labels without altering existing orders
        JsonNode thumsUpMenu = findDishByName(updatedCustomerMenu, "Thums Up");
        long thumsUpId = thumsUpMenu.get("id").asLong();
        String qrToken3 = objectMapper.readTree(tablesBody).get(2).get("qrToken").asText();
        String order3Res = mockMvc.perform(post("/api/public/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of(
                                "qrToken", qrToken3,
                                "items", java.util.List.of(java.util.Map.of("menuItemId", thumsUpId, "quantity", 2, "portion", "HALF"))
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].itemName").value("Thums Up (Option 1)"))
                .andExpect(jsonPath("$.subtotalAmount").value(50.00))
                .andReturn().getResponse().getContentAsString();
        long session3Id = objectMapper.readTree(order3Res).get("sessionId").asLong();

        // Manager edits option labels on Thums Up -> Customer menu shows new labels while placed order keeps Option 1
        mockMvc.perform(put("/api/manager/menu-items/" + thumsUpId)
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.ofEntries(
                                java.util.Map.entry("categoryId", thumsUpMenu.get("categoryId").asLong()),
                                java.util.Map.entry("name", "Thums Up"),
                                java.util.Map.entry("nameMr", "थम्सअप"),
                                java.util.Map.entry("description", "Chilled Thums Up soft drink"),
                                java.util.Map.entry("descriptionMr", "थंडगार थम्सअप"),
                                java.util.Map.entry("price", 50.00),
                                java.util.Map.entry("halfPrice", 25.00),
                                java.util.Map.entry("halfOptionLabel", "250 ml"),
                                java.util.Map.entry("fullOptionLabel", "750 ml"),
                                java.util.Map.entry("dietaryType", "VEG"),
                                java.util.Map.entry("available", true),
                                java.util.Map.entry("preparationTimeMins", 15),
                                java.util.Map.entry("featured", false)
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.halfOptionLabel").value("250 ml"))
                .andExpect(jsonPath("$.fullOptionLabel").value("750 ml"));

        String bill3Body = mockMvc.perform(post("/api/manager/bills/generate")
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"sessionId\":" + session3Id + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].itemName").value("Thums Up (Option 1)"))
                .andReturn().getResponse().getContentAsString();
        JsonNode bill3 = objectMapper.readTree(bill3Body);
        long bill3Id = bill3.get("id").asLong();
        java.math.BigDecimal cashPart = new java.math.BigDecimal("25.00");
        java.math.BigDecimal cardPart = bill3.get("grandTotal").decimalValue().subtract(cashPart);

        mockMvc.perform(post("/api/manager/bills/" + bill3Id + "/payments")
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of(
                                "amount", cashPart,
                                "paymentMethod", "CASH",
                                "notes", "Partial cash"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PARTIAL"));

        mockMvc.perform(post("/api/manager/bills/" + bill3Id + "/payments")
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of(
                                "amount", cardPart,
                                "paymentMethod", "CARD",
                                "referenceNumber", "CARD-TXN-7788"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"));

        mockMvc.perform(post("/api/manager/bills/" + bill3Id + "/close")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.billStatus").value("CLOSED"));

        // Create and verify staff member
        mockMvc.perform(post("/api/manager/staff")
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of(
                                "fullName", "Rohan Waiter",
                                "username", "rohan_w",
                                "password", "Pass@1234",
                                "pin", "5678",
                                "role", "WAITER",
                                "active", true
                        ))))
                .andExpect(status().isOk());

        pinLogin("rohan_w", "5678");
    }

    private JsonNode findDishByName(String menuJson, String name) throws Exception {
        for (JsonNode it : objectMapper.readTree(menuJson).get("items")) {
            if (name.equals(it.get("name").asText())) {
                return it;
            }
        }
        throw new IllegalStateException("Dish not found: " + name);
    }
}
