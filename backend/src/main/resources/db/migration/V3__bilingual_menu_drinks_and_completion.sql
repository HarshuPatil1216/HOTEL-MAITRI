-- ============================================================================
-- Hotel Maitri - Smart Restaurant Management System
-- V3: Bilingual Menu (English + Marathi), Main Categories (VEG, NON_VEG, DRINKS),
--     Drinks Subcategories, Direct Chef COMPLETED Order Status, and
--     Online Payment QR Pending Verification Support
-- ============================================================================

-- 1. Bilingual & Hierarchy columns for menu_categories
ALTER TABLE menu_categories ADD COLUMN name_mr VARCHAR(120);
ALTER TABLE menu_categories ADD COLUMN description_mr VARCHAR(350);
ALTER TABLE menu_categories ADD COLUMN main_group VARCHAR(20) NOT NULL DEFAULT 'VEG';
ALTER TABLE menu_categories ADD COLUMN parent_category_id BIGINT REFERENCES menu_categories(id);

-- 2. Bilingual columns for menu_items
ALTER TABLE menu_items ADD COLUMN name_mr VARCHAR(160);
ALTER TABLE menu_items ADD COLUMN description_mr VARCHAR(600);

-- 3. Marathi snapshot & completion timestamp for orders
ALTER TABLE order_items ADD COLUMN item_name_mr_snapshot VARCHAR(160);
ALTER TABLE orders ADD COLUMN completed_at TIMESTAMP WITH TIME ZONE;

-- 4. Allow customer-submitted pending payment claims & manager verification tracking
ALTER TABLE payments ALTER COLUMN recorded_by_user_id DROP NOT NULL;
ALTER TABLE payments ADD COLUMN verified_by_user_id BIGINT REFERENCES users(id);
ALTER TABLE payments ADD COLUMN verified_at TIMESTAMP WITH TIME ZONE;

-- 5. Update existing categories with Marathi labels and main_group
UPDATE menu_categories SET name_mr = 'स्टार्टर्स', description_mr = 'तंदूरी आणि पॅन-सीअर्ड स्टार्टर्स', main_group = 'VEG' WHERE name = 'Starters';
UPDATE menu_categories SET name_mr = 'मुख्य जेवण', description_mr = 'खास ग्रेव्ही, डाळ आणि शेफ स्पेशल पदार्थ', main_group = 'VEG' WHERE name = 'Main Course';
UPDATE menu_categories SET name_mr = 'भाताचे प्रकार व बिर्याणी', description_mr = 'सुगंधी दम बिर्याणी आणि जिरा राईस', main_group = 'VEG' WHERE name = 'Rice and Biryani';
UPDATE menu_categories SET name_mr = 'चायनीज', description_mr = 'इंडो-चायनीज नूडल्स आणि फ्राइड राईस', main_group = 'VEG' WHERE name = 'Chinese';
UPDATE menu_categories SET name_mr = 'स्नॅक्स', description_mr = 'झटपट खाण्याचे हलके पदार्थ', main_group = 'VEG' WHERE name = 'Snacks';
UPDATE menu_categories SET name_mr = 'पेये', description_mr = 'ताजी पेये, लस्सी आणि कॉफी', main_group = 'DRINKS' WHERE name = 'Beverages';
UPDATE menu_categories SET name_mr = 'गोड पदार्थ', description_mr = 'पारंपारिक भारतीय मिठाई', main_group = 'VEG' WHERE name = 'Desserts';

-- 6. Ensure the 3 Main Categories exist: VEG, NON-VEG, DRINKS
INSERT INTO menu_categories (name, name_mr, description, description_mr, main_group, sort_order, active)
SELECT 'VEG', 'शाकाहारी (व्हेज)', 'Pure vegetarian appetizers, curries, rice and desserts', 'ताजे आणि चविष्ट शाकाहारी पदार्थ', 'VEG', 0, TRUE
WHERE NOT EXISTS (SELECT 1 FROM menu_categories WHERE UPPER(name) = 'VEG');

INSERT INTO menu_categories (name, name_mr, description, description_mr, main_group, sort_order, active)
SELECT 'NON-VEG', 'मांसाहारी (नॉन-व्हेज)', 'Tandoori grills, rich curries and dum biryanis', 'तंदूरी, मसालेदार करी आणि दम बिर्याणी', 'NON_VEG', 0, TRUE
WHERE NOT EXISTS (SELECT 1 FROM menu_categories WHERE UPPER(name) = 'NON-VEG');

INSERT INTO menu_categories (name, name_mr, description, description_mr, main_group, sort_order, active)
SELECT 'DRINKS', 'पेये (ड्रिंक्स)', 'Cold drinks, fresh juices, mineral water and mocktails', 'कोल्ड ड्रिंक्स, ज्यूस, पाणी आणि मॉकटेल्स', 'DRINKS', 0, TRUE
WHERE NOT EXISTS (SELECT 1 FROM menu_categories WHERE UPPER(name) = 'DRINKS');

-- 7. Drinks Subcategories under DRINKS
INSERT INTO menu_categories (name, name_mr, description, description_mr, main_group, parent_category_id, sort_order, active)
SELECT 'Cold Drinks', 'कोल्ड ड्रिंक्स', 'Chilled sodas and aerated beverages', 'थंडगार सॉफ्ट ड्रिंक्स आणि सोडा', 'DRINKS', p.id, 10, TRUE
FROM menu_categories p WHERE UPPER(p.name) = 'DRINKS'
  AND NOT EXISTS (SELECT 1 FROM menu_categories WHERE LOWER(name) = 'cold drinks');

INSERT INTO menu_categories (name, name_mr, description, description_mr, main_group, parent_category_id, sort_order, active)
SELECT 'Juices', 'ज्यूस', 'Freshly pressed seasonal fruit juices', 'ताज्या फळांचे नैसर्गिक ज्यूस', 'DRINKS', p.id, 11, TRUE
FROM menu_categories p WHERE UPPER(p.name) = 'DRINKS'
  AND NOT EXISTS (SELECT 1 FROM menu_categories WHERE LOWER(name) = 'juices');

INSERT INTO menu_categories (name, name_mr, description, description_mr, main_group, parent_category_id, sort_order, active)
SELECT 'Water', 'पाणी', 'Packaged mineral water and sparkling water', 'सीलपॅक मिनरल आणि स्पार्कलिंग वॉटर', 'DRINKS', p.id, 12, TRUE
FROM menu_categories p WHERE UPPER(p.name) = 'DRINKS'
  AND NOT EXISTS (SELECT 1 FROM menu_categories WHERE LOWER(name) = 'water');

INSERT INTO menu_categories (name, name_mr, description, description_mr, main_group, parent_category_id, sort_order, active)
SELECT 'Mocktails', 'मॉकटेल्स', 'Handcrafted refreshing non-alcoholic coolers', 'खास तयार केलेले ताजेतवाने मॉकटेल्स', 'DRINKS', p.id, 13, TRUE
FROM menu_categories p WHERE UPPER(p.name) = 'DRINKS'
  AND NOT EXISTS (SELECT 1 FROM menu_categories WHERE LOWER(name) = 'mocktails');

-- Link existing Beverages category under DRINKS
UPDATE menu_categories
SET parent_category_id = (SELECT id FROM menu_categories WHERE UPPER(name) = 'DRINKS')
WHERE name = 'Beverages' AND parent_category_id IS NULL;

-- 8. Marathi Translations for existing seeded menu items
UPDATE menu_items SET name_mr = 'पनीर टिक्का', description_mr = 'मसालेदार दह्यात मॅरिनेट करून कोळशावर भाजलेले पनीर आणि पुदिना चटणी' WHERE name = 'Paneer Tikka';
UPDATE menu_items SET name_mr = 'क्रिस्पी व्हेज मंच्युरियन ड्राय', description_mr = 'लसूण, कांद्याची पात आणि सॉया सॉसमध्ये परतलेले कुरकुरीत व्हेज बॉल्स' WHERE name = 'Crispy Veg Manchurian Dry';
UPDATE menu_items SET name_mr = 'चिकन तंदूरी हाफ', description_mr = 'काश्मिरी मिरची आणि खास मसाल्यांमध्ये तंदूरवर भाजलेले चिकन' WHERE name = 'Chicken Tandoori Half';
UPDATE menu_items SET name_mr = 'पनीर बटर मसाला', description_mr = 'लोणी, काजू आणि टोमॅटोच्या मखमली ग्रेव्हीतील मऊ पनीर' WHERE name = 'Paneer Butter Masala';
UPDATE menu_items SET name_mr = 'डाळ तडका', description_mr = 'साजूक तूप, जिरे आणि लसणाची फोडणी दिलेली पिवळी डाळ' WHERE name = 'Dal Tadka';
UPDATE menu_items SET name_mr = 'बटर चिकन', description_mr = 'मखमली टोमॅटो-बटर ग्रेव्हीमधील चविष्ट तंदूरी चिकन' WHERE name = 'Butter Chicken';
UPDATE menu_items SET name_mr = 'बटर गार्लिक नान', description_mr = 'भाजलेला लसूण आणि लोणी लावलेला मऊ तंदूरी नान' WHERE name = 'Butter Garlic Naan';
UPDATE menu_items SET name_mr = 'हैदराबादी व्हेज दम बिर्याणी', description_mr = 'केशर, भाज्या, पुदिना आणि रायत्यासह सुगंधी बासमती दम बिर्याणी' WHERE name = 'Hyderabadi Veg Dum Biryani';
UPDATE menu_items SET name_mr = 'रॉयल चिकन दम बिर्याणी', description_mr = 'मसालेदार चिकन आणि केशरी बासमती तांदळाची शाही दम बिर्याणी' WHERE name = 'Royal Chicken Dum Biryani';
UPDATE menu_items SET name_mr = 'व्हेज हक्का नूडल्स', description_mr = 'ताज्या भाज्या आणि तिळाच्या तेलात टॉस केलेले नूडल्स' WHERE name = 'Veg Hakka Noodles';
UPDATE menu_items SET name_mr = 'शेझवान चिकन फ्राइड राईस', description_mr = 'घरगुती शेझवान सॉस आणि चिकनसह झणझणीत फ्राइड राईस' WHERE name = 'Schezwan Chicken Fried Rice';
UPDATE menu_items SET name_mr = 'मसाला पापड व चटणी', description_mr = 'कांदा, टोमॅटो आणि कोथिंबीर घातलेला कुरकुरीत मसाला पापड' WHERE name = 'Masala Papad & Chutney';
UPDATE menu_items SET name_mr = 'क्लासिक कोल्ड कॉफी', description_mr = 'थंडगार दूध, एस्प्रेसो आणि चॉकलेट सिरपसह कोल्ड कॉफी' WHERE name = 'Classic Cold Coffee';
UPDATE menu_items SET name_mr = 'फ्रेश मँगो लस्सी', description_mr = 'हापूस आंबा आणि वेलचीची घट्ट चविष्ट लस्सी' WHERE name = 'Fresh Mango Lassi';
UPDATE menu_items SET name_mr = 'गरमागरम गुलाबजाम (२ नग)', description_mr = 'केशर-गुलाबाच्या पाकात मुरलेले मऊ खव्याचे गुलाबजाम' WHERE name = 'Warm Gulab Jamun (2 Pcs)';

-- 9. Seed representative items for Drinks subcategories
INSERT INTO menu_items (category_id, name, name_mr, description, description_mr, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Masala Jeera Soda', 'मसाला जिरा सोडा', 'Chilled sparkling fizz with roasted cumin and black salt', 'भाजलेले जिरे आणि काळ्या मिठासह थंडगार मसाला सोडा', 70.00,
       'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80', 'VEG', TRUE, 4, FALSE
FROM menu_categories c WHERE c.name = 'Cold Drinks'
  AND NOT EXISTS (SELECT 1 FROM menu_items WHERE name = 'Masala Jeera Soda');

INSERT INTO menu_items (category_id, name, name_mr, description, description_mr, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Fresh Watermelon Juice', 'ताजा कलिंगड ज्यूस', 'Cold-pressed sweet watermelon juice with mint', 'पुदिन्यासह ताज्या कलिंगडाचा थंडगार ज्यूस', 110.00,
       'https://images.unsplash.com/photo-1589733955941-5eeaf752f6dd?auto=format&fit=crop&w=800&q=80', 'VEG', TRUE, 6, FALSE
FROM menu_categories c WHERE c.name = 'Juices'
  AND NOT EXISTS (SELECT 1 FROM menu_items WHERE name = 'Fresh Watermelon Juice');

INSERT INTO menu_items (category_id, name, name_mr, description, description_mr, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Packaged Mineral Water (1L)', 'मिनरल वॉटर (१ लिटर)', 'Chilled or room-temperature sealed drinking water bottle', 'थंड किंवा सामान्य सीलबंद पिण्याचे पाणी', 25.00,
       'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=800&q=80', 'VEG', TRUE, 2, FALSE
FROM menu_categories c WHERE c.name = 'Water'
  AND NOT EXISTS (SELECT 1 FROM menu_items WHERE name = 'Packaged Mineral Water (1L)');

INSERT INTO menu_items (category_id, name, name_mr, description, description_mr, price, image_url, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, 'Virgin Mint Mojito', 'व्हर्जिन मिंट मोहितो', 'Crushed fresh mint, lime wedges and sparkling cooler', 'ताजा पुदिना, लिंबू आणि सोड्याचे थंडगार मॉकटेल', 140.00,
       'https://images.unsplash.com/photo-1551538827-9c037cb4f32a?auto=format&fit=crop&w=800&q=80', 'VEG', TRUE, 6, TRUE
FROM menu_categories c WHERE c.name = 'Mocktails'
  AND NOT EXISTS (SELECT 1 FROM menu_items WHERE name = 'Virgin Mint Mojito');
