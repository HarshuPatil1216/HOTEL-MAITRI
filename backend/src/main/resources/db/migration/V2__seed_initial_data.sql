-- ============================================================================
-- Hotel Maitri - Smart Restaurant Management System
-- V2: Initial Reference & Catalog Seed Data (Idempotent)
-- ============================================================================

INSERT INTO roles (name, description) VALUES
    ('MANAGER', 'Restaurant Owner / Manager with full administrative, billing, analytics and staff control'),
    ('CHEF', 'Kitchen Display System operator for real-time order preparation'),
    ('WAITER', 'Floor service staff for table-side order entry and serving');

INSERT INTO restaurant_settings (
    restaurant_name,
    tagline,
    logo_url,
    address,
    contact_number,
    email,
    opening_hours,
    gst_number,
    gst_percentage,
    currency_symbol,
    menu_theme,
    upi_id,
    upi_name
) VALUES (
    'Hotel Maitri',
    'Authentic Culinary Craft & Warm Hospitality',
    '',
    'MG Road, Near City Center, Pune, Maharashtra 411001',
    '+91 98230 00000',
    'hello@hotelmaitri.com',
    '11:00 AM - 11:30 PM (Daily)',
    '27AABCH1234F1Z5',
    5.00,
    '₹',
    'SAFFRON_HERITAGE',
    'hotelmaitri@upi',
    'Hotel Maitri Hospitality'
);

INSERT INTO restaurant_tables (table_number, display_name, capacity, qr_token, status, active) VALUES
    (1, 'Table 1 (Window)', 4, 'maitri-tbl-1-a8f3d91c', 'AVAILABLE', TRUE),
    (2, 'Table 2 (Window)', 4, 'maitri-tbl-2-b4e7c20a', 'AVAILABLE', TRUE),
    (3, 'Table 3 (Center)', 4, 'maitri-tbl-3-c91f84e2', 'AVAILABLE', TRUE),
    (4, 'Table 4 (Center)', 2, 'maitri-tbl-4-d72b19f5', 'AVAILABLE', TRUE),
    (5, 'Table 5 (Family)', 6, 'maitri-tbl-5-e36a50c8', 'AVAILABLE', TRUE),
    (6, 'Table 6 (Family)', 6, 'maitri-tbl-6-f14d82b7', 'AVAILABLE', TRUE),
    (7, 'Table 7 (Lounge)', 4, 'maitri-tbl-7-g58c93a1', 'AVAILABLE', TRUE),
    (8, 'Table 8 (VIP)',    8, 'maitri-tbl-8-h92e47d6', 'AVAILABLE', TRUE);

INSERT INTO menu_categories (name, description, sort_order, active) VALUES
    ('Starters', 'Crisp tandoori and pan-seared appetizers', 1, TRUE),
    ('Main Course', 'Signature curries, dals and chef specials', 2, TRUE),
    ('Rice and Biryani', 'Aromatic dum biryanis and steamed rice', 3, TRUE),
    ('Chinese', 'Wok-tossed Indo-Chinese classics', 4, TRUE),
    ('Snacks', 'Quick bites and evening chaats', 5, TRUE),
    ('Beverages', 'Refreshing coolers, lassi and artisan coffee', 6, TRUE),
    ('Desserts', 'Traditional Indian sweets and warm desserts', 7, TRUE);

-- Initial authentic menu items (Images via high-availability Unsplash URLs; Manager can edit/upload anytime)
INSERT INTO menu_items (category_id, name, description, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Paneer Tikka', 'Char-grilled cottage cheese marinated in spiced yogurt with bell peppers and mint chutney', 260.00,
       'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=800&q=80', 'VEG', TRUE, 18, TRUE
FROM menu_categories c WHERE c.name = 'Starters';

INSERT INTO menu_items (category_id, name, description, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Crispy Veg Manchurian Dry', 'Golden vegetable dumplings tossed in garlic, spring onion and soy glaze', 210.00,
       'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=800&q=80', 'VEG', TRUE, 15, FALSE
FROM menu_categories c WHERE c.name = 'Starters';

INSERT INTO menu_items (category_id, name, description, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Chicken Tandoori Half', 'Smoky clay-oven roasted chicken marinated in Kashmiri chili and aromatic spices', 340.00,
       'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=80', 'NON_VEG', TRUE, 22, TRUE
FROM menu_categories c WHERE c.name = 'Starters';

INSERT INTO menu_items (category_id, name, description, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Paneer Butter Masala', 'Velvety tomato-cashew gravy finished with butter, fenugreek and soft paneer cubes', 290.00,
       'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80', 'VEG', TRUE, 18, TRUE
FROM menu_categories c WHERE c.name = 'Main Course';

INSERT INTO menu_items (category_id, name, description, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Dal Tadka', 'Yellow lentils slow-simmered and tempered with cumin, garlic and desi ghee', 210.00,
       'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80', 'VEG', TRUE, 14, FALSE
FROM menu_categories c WHERE c.name = 'Main Course';

INSERT INTO menu_items (category_id, name, description, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Butter Chicken', 'Tender tandoori chicken simmered in rich spiced makhani sauce', 360.00,
       'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80', 'NON_VEG', TRUE, 20, TRUE
FROM menu_categories c WHERE c.name = 'Main Course';

INSERT INTO menu_items (category_id, name, description, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Butter Garlic Naan', 'Soft tandoori flatbread brushed with roasted garlic and cultured butter', 75.00,
       'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80', 'VEG', TRUE, 8, FALSE
FROM menu_categories c WHERE c.name = 'Main Course';

INSERT INTO menu_items (category_id, name, description, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Hyderabadi Veg Dum Biryani', 'Long-grain basmati rice layered with saffron, garden vegetables, mint and raita', 250.00,
       'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80', 'VEG', TRUE, 20, TRUE
FROM menu_categories c WHERE c.name = 'Rice and Biryani';

INSERT INTO menu_items (category_id, name, description, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Royal Chicken Dum Biryani', 'Slow-cooked saffron basmati biryani with spiced marinated chicken and salan', 330.00,
       'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=800&q=80', 'NON_VEG', TRUE, 22, TRUE
FROM menu_categories c WHERE c.name = 'Rice and Biryani';

INSERT INTO menu_items (category_id, name, description, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Veg Hakka Noodles', 'Wok-tossed noodles with julienned cabbage, carrots, peppers and sesame oil', 220.00,
       'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=800&q=80', 'VEG', TRUE, 14, FALSE
FROM menu_categories c WHERE c.name = 'Chinese';

INSERT INTO menu_items (category_id, name, description, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Schezwan Chicken Fried Rice', 'Fiery wok-fried rice with tender chicken strips and house Schezwan chili paste', 260.00,
       'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=800&q=80', 'NON_VEG', TRUE, 15, FALSE
FROM menu_categories c WHERE c.name = 'Chinese';

INSERT INTO menu_items (category_id, name, description, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Masala Papad & Chutney', 'Crisp roasted lentil papad topped with spiced onions, tomatoes and fresh coriander', 65.00,
       'https://images.unsplash.com/photo-1601050690117-94f5f6fa8bd7?auto=format&fit=crop&w=800&q=80', 'VEG', TRUE, 6, FALSE
FROM menu_categories c WHERE c.name = 'Snacks';

INSERT INTO menu_items (category_id, name, description, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Classic Cold Coffee', 'Chilled espresso blended with creamy milk and dark cocoa drizzle', 110.00,
       'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80', 'VEG', TRUE, 6, TRUE
FROM menu_categories c WHERE c.name = 'Beverages';

INSERT INTO menu_items (category_id, name, description, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Fresh Mango Lassi', 'Thick churned yogurt smoothie blended with Alphonso mango pulp and cardamom', 120.00,
       'https://images.unsplash.com/photo-1527661591475-527312dd65f5?auto=format&fit=crop&w=800&q=80', 'VEG', TRUE, 5, FALSE
FROM menu_categories c WHERE c.name = 'Beverages';

INSERT INTO menu_items (category_id, name, description, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Warm Gulab Jamun (2 Pcs)', 'Melt-in-mouth khoya dumplings soaked in saffron-rose sugar syrup', 110.00,
       'https://images.unsplash.com/photo-1666190092159-3171cf0fbb12?auto=format&fit=crop&w=800&q=80', 'VEG', TRUE, 8, TRUE
FROM menu_categories c WHERE c.name = 'Desserts';
