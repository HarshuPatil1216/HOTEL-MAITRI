-- ============================================================================
-- Hotel Maitri Lodging & Garden Restaurant
-- V4: Official 4-Page Menu Card Import (11 Categories, 130 Dishes) +
--     Half/Full Pricing + Official Contact & Static UPI Details
-- ============================================================================

-- 1. Schema additions for Half/Full portion pricing & editable option labels
ALTER TABLE menu_items ADD COLUMN half_price NUMERIC(12,2);
ALTER TABLE menu_items ADD COLUMN half_option_label VARCHAR(60);
ALTER TABLE menu_items ADD COLUMN full_option_label VARCHAR(60);
ALTER TABLE order_items ADD COLUMN portion_size VARCHAR(20) NOT NULL DEFAULT 'FULL';

-- 2. Update default restaurant settings only if still on initial placeholders
UPDATE restaurant_settings
SET restaurant_name = 'Hotel Maitri Lodging & Garden Restaurant',
    tagline = 'We Serve Quality — Shravani Udyog Samuh'
WHERE restaurant_name = 'Hotel Maitri';

UPDATE restaurant_settings
SET contact_number = '7378522256 / 9637907272'
WHERE contact_number = '+91 98230 00000';

UPDATE restaurant_settings
SET upi_id = 'adityaburkul47-1@okhdfcbank',
    upi_name = 'Aditya Burkul'
WHERE upi_id IS NULL OR upi_id = '' OR upi_id = 'hotelmaitri@upi';

-- 3. Deactivate generic demo categories & demo items safely (preserving all order/bill history)
UPDATE menu_categories
SET active = FALSE
WHERE name IN ('Starters', 'Main Course', 'Rice and Biryani', 'Chinese', 'Snacks', 'Beverages', 'Desserts', 'Juices', 'Water', 'Mocktails');

UPDATE menu_items SET available = FALSE;
UPDATE menu_items
SET category_id = (SELECT id FROM menu_categories WHERE name = 'Beverages')
WHERE name = 'Masala Jeera Soda' AND EXISTS (SELECT 1 FROM menu_categories WHERE name = 'Beverages');

-- 4. Ensure 11 Official Categories (reusing Cold Drinks if created in V3)
INSERT INTO menu_categories (name, name_mr, description, description_mr, main_group, sort_order, active)
SELECT 'Veg Punjabi Dishes', 'व्हेज पंजाबी डिशेस', 'Rich Punjabi vegetarian curries, paneer, kofta & dals', 'चविष्ट पंजाबी पनीर, भाजी व डाळ प्रकार', 'VEG', 1, TRUE
WHERE NOT EXISTS (SELECT 1 FROM menu_categories WHERE LOWER(name) = 'veg punjabi dishes');

INSERT INTO menu_categories (name, name_mr, description, description_mr, main_group, sort_order, active)
SELECT 'Veg Starters', 'व्हेज स्टार्टर', 'Crisp veg starters, fries & papad', 'कुरकुरीत व्हेज स्टार्टर्स व पापड', 'VEG', 2, TRUE
WHERE NOT EXISTS (SELECT 1 FROM menu_categories WHERE LOWER(name) = 'veg starters');

INSERT INTO menu_categories (name, name_mr, description, description_mr, main_group, sort_order, active)
SELECT 'Non-Veg – Mutton', 'मटण', 'Mutton handi (Half/Full), sukka, masala & specialties', 'मटण हंडी (हाफ/फुल), सुक्का व स्पेशल', 'NON_VEG', 3, TRUE
WHERE NOT EXISTS (SELECT 1 FROM menu_categories WHERE LOWER(name) = 'non-veg – mutton');

INSERT INTO menu_categories (name, name_mr, description, description_mr, main_group, sort_order, active)
SELECT 'Non-Veg – Chicken', 'चिकण', 'Chicken handi (Half/Full), masala, fry & sukka', 'चिकण हंडी (हाफ/फुल), मसाला व फ्राय', 'NON_VEG', 4, TRUE
WHERE NOT EXISTS (SELECT 1 FROM menu_categories WHERE LOWER(name) = 'non-veg – chicken');

INSERT INTO menu_categories (name, name_mr, description, description_mr, main_group, sort_order, active)
SELECT 'Thali System', 'थाळी सिस्टीम', 'Complete non-veg & egg meal thalis', 'संपूर्ण मटन, चिकन, मच्छी व अंडा थाळी', 'NON_VEG', 5, TRUE
WHERE NOT EXISTS (SELECT 1 FROM menu_categories WHERE LOWER(name) = 'thali system');

INSERT INTO menu_categories (name, name_mr, description, description_mr, main_group, sort_order, active)
SELECT 'Biryani', 'बिर्याणी', 'Mutton, chicken & egg biryanis', 'मटण, चिकण व अंडा बिर्याणी', 'NON_VEG', 6, TRUE
WHERE NOT EXISTS (SELECT 1 FROM menu_categories WHERE LOWER(name) = 'biryani');

INSERT INTO menu_categories (name, name_mr, description, description_mr, main_group, sort_order, active)
SELECT 'Fish', 'मच्छी', 'Fresh fish fry, tawa, curry & masala', 'ताजी मच्छी फ्राय, तवा, करी व मसाला', 'NON_VEG', 7, TRUE
WHERE NOT EXISTS (SELECT 1 FROM menu_categories WHERE LOWER(name) = 'fish');

INSERT INTO menu_categories (name, name_mr, description, description_mr, main_group, sort_order, active)
SELECT 'Egg System', 'अंडा सिस्टीम', 'Egg curry, masala, omelette & bhurji', 'अंडा करी, मसाला, ऑम्लेट व बुर्जी', 'NON_VEG', 8, TRUE
WHERE NOT EXISTS (SELECT 1 FROM menu_categories WHERE LOWER(name) = 'egg system');

INSERT INTO menu_categories (name, name_mr, description, description_mr, main_group, sort_order, active)
SELECT 'Rice', 'राईस', 'Veg biryani, pulao, jeera/plain rice (Half/Full) & khichdi', 'व्हेज बिर्याणी, पुलाव, जिरा/प्लेन राईस व खिचडी', 'VEG', 9, TRUE
WHERE NOT EXISTS (SELECT 1 FROM menu_categories WHERE LOWER(name) = 'rice');

INSERT INTO menu_categories (name, name_mr, description, description_mr, main_group, sort_order, active)
SELECT 'Roti', 'रोटी', 'Roti, naan, kulcha, paratha, chapati & bhakri', 'रोटी, नान, कुलचा, पराठा, चपाती व भाकरी', 'VEG', 10, TRUE
WHERE NOT EXISTS (SELECT 1 FROM menu_categories WHERE LOWER(name) = 'roti');

INSERT INTO menu_categories (name, name_mr, description, description_mr, main_group, parent_category_id, sort_order, active)
SELECT 'Cold Drinks', 'कोल्ड्रींक्स्', 'Chilled soft drinks, soda & mineral water', 'थंडगार कोल्ड्रींक्स्, सोडा व पाणी बॉटल', 'DRINKS', p.id, 11, TRUE
FROM menu_categories p WHERE UPPER(p.name) = 'DRINKS'
  AND NOT EXISTS (SELECT 1 FROM menu_categories WHERE LOWER(name) = 'cold drinks');

UPDATE menu_categories
SET name_mr = 'कोल्ड्रींक्स्',
    description = 'Chilled soft drinks, soda & mineral water',
    description_mr = 'थंडगार कोल्ड्रींक्स्, सोडा व पाणी बॉटल',
    main_group = 'DRINKS',
    sort_order = 11,
    active = TRUE
WHERE LOWER(name) = 'cold drinks';

-- 5. Stage Official 130 Dishes in a temporary table so upsert is duplicate-free and preserves existing IDs
CREATE TEMP TABLE official_menu_stage (
    category_name     VARCHAR(100) NOT NULL,
    name_en           VARCHAR(150) NOT NULL,
    name_mr           VARCHAR(160) NOT NULL,
    desc_en           VARCHAR(600) NOT NULL,
    desc_mr           VARCHAR(600) NOT NULL,
    price_full        NUMERIC(12,2) NOT NULL,
    price_half        NUMERIC(12,2),
    half_option_label VARCHAR(60),
    full_option_label VARCHAR(60),
    dietary_type      VARCHAR(20) NOT NULL,
    featured          BOOLEAN NOT NULL DEFAULT FALSE
);

-- === PAGE 2: VEG PUNJABI DISHES (54 items) ===
INSERT INTO official_menu_stage (category_name, name_en, name_mr, desc_en, desc_mr, price_full, price_half, dietary_type, featured) VALUES
('Veg Punjabi Dishes', 'Paneer Banjara', 'पनीर बंजारा', 'Spiced paneer cooked in rustic Punjabi masala gravy', 'चटकदार पंजाबी मसाल्यातील पनीर बंजारा', 210.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Paneer Lasooni', 'पनीर लसुनी', 'Soft paneer simmered in roasted garlic and tomato-onion gravy', 'भाजलेल्या लसणाच्या स्वादातील पनीर लसुनी', 220.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Paneer Tikka Masala', 'पनीर टिक्का मसाला', 'Char-grilled paneer tikka cubes in rich spiced tomato gravy', 'तंदूरी पनीर टिक्का मसालेदार ग्रेव्हीत', 240.00, NULL, 'VEG', TRUE),
('Veg Punjabi Dishes', 'Paneer Butter Masala', 'पनीर बटर मसाला', 'Velvety butter tomato-cashew gravy with soft paneer cubes', 'लोणी आणि काजू-टोमॅटोच्या मखमली ग्रेव्हीतील पनीर', 200.00, NULL, 'VEG', TRUE),
('Veg Punjabi Dishes', 'Paneer Masala', 'पनीर मसाला', 'Classic homestyle spiced paneer curry', 'पारंपारिक चविष्ट पनीर मसाला', 170.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Palak Paneer', 'पालक पनीर', 'Cottage cheese cubes simmered in smooth tempered spinach puree', 'ताज्या पालक ग्रेव्हीतील मऊ पनीर', 200.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Plain Palak', 'प्लेन पालक', 'Tempered creamy spinach curry with garlic and cumin', 'लसूण व जिऱ्याची फोडणी दिलेली प्लेन पालक भाजी', 160.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Palak Matar Masala', 'पालक मटर मसाला', 'Green peas cooked in spiced spinach masala', 'पालक आणि हिरव्या मटारची मसालेदार भाजी', 210.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Kaju Curry', 'काजू करी', 'Roasted cashews simmered in creamy mild spiced gravy', 'भाजलेले काजू क्रीमी ग्रेव्हीत', 180.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Kaju Masala', 'काजू मसाला', 'Whole cashews cooked in rich aromatic onion-tomato masala', 'मसालेदार कांदा-टोमॅटो ग्रेव्हीतील काजू मसाला', 200.00, NULL, 'VEG', TRUE),
('Veg Punjabi Dishes', 'Mix Veg', 'मिक्स व्हेज', 'Assorted seasonal vegetables tossed in balanced Indian gravy', 'ताज्या मिश्र भाज्यांची चविष्ट भाजी', 200.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Veg Chingari', 'व्हेज चिंगारी', 'Fiery mixed vegetable curry with bold spices', 'झणझणीत मसाल्यांची व्हेज चिंगारी', 210.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Veg Bhuna', 'व्हेज भूना', 'Slow-roasted vegetables in thick caramelized onion masala', 'कांदा-मसाल्यात मंद आचेवर परतलेली व्हेज भूना', 210.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Veg Jaipuri', 'व्हेज जयपुरी', 'Rajasthani-style mixed vegetables topped with crisp papad', 'राजस्थानी पद्धतीची व्हेज जयपुरी', 210.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Veg Kolhapuri', 'व्हेज कोल्हापूरी', 'Spicy Kolhapuri red chili and coconut masala with veggies', 'झणझणीत कोल्हापूरी मसाल्यातील मिक्स भाज्या', 200.00, NULL, 'VEG', TRUE),
('Veg Punjabi Dishes', 'Veg Maratha', 'व्हेज मराठा', 'Veg cutlets served in rich spicy Maratha gravy', 'खास मराठा रश्श्यातील व्हेज कोफ्ता भाजी', 210.00, NULL, 'VEG', TRUE),
('Veg Punjabi Dishes', 'Veg Hyderabadi', 'व्हेज हैद्राबादी', 'Aromatic Hyderabadi green herb and spice vegetable curry', 'पुदिना आणि मसाल्यांची व्हेज हैद्राबादी', 210.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Veg Makhanwala', 'व्हेज मख्खनवाला', 'Mixed vegetables in rich buttery tomato makhani sauce', 'लोणी व टोमॅटोच्या क्रीमी ग्रेव्हीतील व्हेज मख्खनवाला', 220.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Veg Kheema', 'व्हेज खिमा', 'Finely minced vegetables cooked in aromatic kheema masala', 'बारीक चिरलेल्या भाज्यांचा मसालेदार व्हेज खिमा', 220.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Veg Tufani', 'व्हेज तुफानी', 'Spicy chef-special vegetable gravy with roasted chilies', 'तिखट आणि चटकदार व्हेज तुफानी', 220.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Veg Tawa', 'व्हेज तवा', 'Griddle-tossed vegetables with capsicum and dry spices', 'तव्यावर परतलेली मसालेदार व्हेज तवा भाजी', 220.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Mushroom Pahadi', 'मशरुम पहाडी', 'Mushrooms cooked in fresh coriander-mint pahadi masala', 'कोथिंबीर-पुदिन्याच्या हिरव्या मसाल्यातील मशरुम पहाडी', 240.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Mushroom Butter Masala', 'मशरुम बटर मसाला', 'Tender mushrooms simmered in rich butter tomato gravy', 'मखमली बटर ग्रेव्हीतील मशरुम बटर मसाला', 250.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Veg Diwani Handi', 'व्हेज दिवानी हंडी', 'Royal mixed vegetables slow-cooked in creamy handi gravy', 'शाही हंडी ग्रेव्हीतील व्हेज दिवानी हंडी', 260.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Veg Handi', 'व्हेज हंडी', 'Traditional clay-pot style mixed vegetable handi', 'पारंपारिक चवीची व्हेज हंडी', 220.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Veg Malvani', 'व्हेज मालवणी', 'Coastal Malvani coconut-spiced vegetable curry', 'मालवणी वाटणातील चविष्ट व्हेज मालवणी', 260.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Shahi Paneer', 'शाही पनीर', 'Royal creamy cashew-saffron gravy with paneer cubes', 'काजू आणि केशराच्या शाही ग्रेव्हीतील शाही पनीर', 220.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Malai Kofta', 'मलाई कोप्ता', 'Soft paneer-potato dumplings in velvety sweet-spiced gravy', 'मऊ मलाई कोप्ते क्रीमी शाही ग्रेव्हीत', 250.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Paneer Kofta', 'पनीर कोप्ता', 'Spiced paneer dumplings simmered in rich onion-tomato gravy', 'मऊ पनीर कोप्ते मसालेदार ग्रेव्हीत', 260.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Kaju Paneer Masala', 'काजू पनीर मसाला', 'Roasted cashews and paneer in rich festive masala gravy', 'भाजलेले काजू आणि पनीर खास मसाला ग्रेव्हीत', 260.00, NULL, 'VEG', TRUE),
('Veg Punjabi Dishes', 'Paneer Chingari', 'पनीर चिंगारी', 'Spicy pan-seared paneer strips in fiery masala', 'झणझणीत आणि मसालेदार पनीर चिंगारी', 260.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Dum Aloo Punjabi', 'दम आलू पंजाबी', 'Baby potatoes slow-cooked in spiced Punjabi yogurt-tomato gravy', 'दही व टोमॅटोच्या पंजाबी ग्रेव्हीतील दम आलू', 230.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Matar Paneer', 'मटर पनीर', 'Green peas and cottage cheese in classic spiced tomato gravy', 'हिरवे मटार आणि पनीरची पारंपारिक भाजी', 220.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Babycorn Mushroom Masala', 'बेबीकॉर्न मशरुम मसाला', 'Crisp babycorn and mushrooms cooked in rich masala gravy', 'बेबीकॉर्न आणि मशरुमची मसालेदार भाजी', 240.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Veg Kadai', 'व्हेज कडाई', 'Vegetables and bell peppers tossed in crushed coriander kadai masala', 'शिमला मिरची आणि कडाई मसाल्यातील व्हेज कडाई', 220.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Mushroom Kadai', 'मशरुम कडाई', 'Mushrooms and capsicum cooked in aromatic kadai spices', 'मशरुम आणि शिमला मिरची कडाई मसाल्यात', 260.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Paneer Kadai', 'पनीर कडाई', 'Paneer cubes with onions and capsicum in roasted kadai masala', 'पनीर आणि शिमला मिरची खास कडाई मसाल्यात', 260.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Methi Matar Masala', 'मेथी मटर मसाला', 'Fresh fenugreek leaves and green peas in creamy masala', 'ताजी मेथी आणि मटारची क्रीमी भाजी', 220.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Methi Fry', 'मेथी फ्राय', 'Fresh fenugreek stir-fried with garlic, green chili & spices', 'लसूण आणि हिरव्या मिरचीत परतलेली मेथी फ्राय', 160.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Methi Besan', 'मेथी बेसन', 'Traditional Maharashtrian fenugreek and gram-flour stir-fry', 'पारंपारिक चविष्ट मेथी बेसन', 140.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Bhendi Fry', 'भेंडी फ्राय', 'Crisp pan-fried okra tossed with onions and spices', 'कुरकुरीत आणि चविष्ट भेंडी फ्राय', 140.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Bhendi Masala', 'भेंडी मसाला', 'Tender okra simmered in onion-tomato masala', 'कांदा-टोमॅटो मसाल्यातील भेंडी मसाला', 160.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Baingan Masala', 'बेंगन मसाला', 'Brinjal cooked in rich spiced peanut-onion masala', 'शेंगदाणा व मसाल्यातील चविष्ट बेंगन मसाला', 160.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Baingan Curry', 'बेंगन करी', 'Homestyle brinjal curry with traditional spices', 'घरगुती चवीची बेंगन करी', 140.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Baingan Bharta', 'बैंगन भर्ता', 'Smoky fire-roasted mashed eggplant tempered with garlic & onions', 'चुलीवर भाजलेल्या वांग्याचे खमंग भरीत', 160.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Akkha Masoor', 'अख्खा मसूर', 'Whole brown lentils slow-cooked with garlic and Kolhapuri spices', 'लसूण व मसाल्यात शिजवलेला अख्खा मसूर', 140.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Matki Masala', 'मटकी मसाला', 'Sprouted moth beans cooked in spicy Maharashtrian masala', 'मोड आलेल्या मटकीची मसालेदार भाजी', 160.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Shev Bhaji', 'शेव भाजी', 'Thick spicy Maharashtrian curry topped with crisp gram sev', 'झणझणीत रश्श्यातील खास शेव भाजी', 160.00, NULL, 'VEG', TRUE),
('Veg Punjabi Dishes', 'Sheng Bhaji', 'शेंग भाजी', 'Drumstick pods cooked in traditional spiced gravy', 'चविष्ट शेवग्याच्या शेंगांची भाजी', 140.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Tomato Chutney', 'टोमॅटो चटणी', 'Tangy tempered tomato-garlic chutney bhaji', 'लसूण-कांद्याची फोडणी दिलेली चटकदार टोमॅटो चटणी', 140.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Besan (Pithala)', 'बेसन (पिटल)', 'Classic Maharashtrian spiced gram-flour pithala', 'अस्सल गावरान चवीचे गरमागरम बेसन पिटल', 140.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Dal Fry', 'दाल फ्राय', 'Yellow lentils simmered with onion, tomato and spices', 'कांदा-टोमॅटोची फोडणी दिलेली चविष्ट दाल फ्राय', 130.00, NULL, 'VEG', FALSE),
('Veg Punjabi Dishes', 'Dal Tadka', 'दाल तडका', 'Yellow lentils finished with sizzling cumin-garlic ghee tadka', 'साजूक तूप, जिरे व लसणाचा खमंग तडका दिलेली डाळ', 140.00, NULL, 'VEG', TRUE),
('Veg Punjabi Dishes', 'Dal Kolhapuri', 'दाल कोल्हापूरी', 'Spicy Kolhapuri-tempered yellow lentil curry', 'झणझणीत कोल्हापूरी तडक्याची डाळ', 140.00, NULL, 'VEG', FALSE),

-- === PAGE 2: VEG STARTERS (9 items) ===
('Veg Starters', 'Paneer Manchurian', 'पनीर मंच्युरियन', 'Crispy paneer cubes tossed in garlic-soy Manchurian sauce', 'लसूण-सॉया सॉसमध्ये परतलेले पनीर मंच्युरियन', 170.00, NULL, 'VEG', FALSE),
('Veg Starters', 'Gobi Manchurian', 'गोबी मुच्युरियन', 'Crispy cauliflower florets tossed in Indo-Chinese Manchurian glaze', 'कुरकुरीत फ्लॉवरचे गोबी मंच्युरियन', 130.00, NULL, 'VEG', FALSE),
('Veg Starters', 'Paneer Chilli', 'पनीर चिल्ली', 'Wok-tossed paneer with bell peppers, onions & spicy chili sauce', 'शिमला मिरची व तिखट सॉसमध्ये पनीर चिल्ली', 180.00, NULL, 'VEG', TRUE),
('Veg Starters', 'Paneer 65', 'पनीर ६५', 'Crispy spiced fried paneer tossed with curry leaves and chilies', 'कढीपत्ता व मिरचीच्या फोडणीतील कुरकुरीत पनीर ६५', 160.00, NULL, 'VEG', FALSE),
('Veg Starters', 'Veg Manchurian', 'व्हेज मंच्युरियन', 'Golden vegetable dumplings tossed in savory garlic soy sauce', 'कुरकुरीत व्हेज मंच्युरियन बॉल्स', 140.00, NULL, 'VEG', TRUE),
('Veg Starters', 'Finger Chips', 'फिंगर चिप्स', 'Crispy salted golden potato fries', 'कुरकुरीत गोल्डन फिंगर चिप्स', 70.00, NULL, 'VEG', FALSE),
('Veg Starters', 'Masala Papad', 'मसाला पापड', 'Crisp papad topped with spiced onions, tomatoes and coriander', 'कांदा-टोमॅटो व मसाल्यासह कुरकुरीत मसाला पापड', 35.00, NULL, 'VEG', FALSE),
('Veg Starters', 'Fry Papad', 'फ्राय पापड', 'Golden crisp fried lentil papad', 'तळलेला कुरकुरीत फ्राय पापड', 30.00, NULL, 'VEG', FALSE),
('Veg Starters', 'Roasted Papad', 'रोस्ट पापड', 'Lightly flame-roasted crisp papad', 'भाजलेला कुरकुरीत रोस्ट पापड', 25.00, NULL, 'VEG', FALSE),

-- === PAGE 3: NON-VEG MUTTON (11 items, first 4 have Half/Full) ===
('Non-Veg – Mutton', 'Mutton Handi Gravy', 'मटण हंडी ग्रेव्ही', 'Slow-cooked tender mutton in traditional rich handi gravy', 'मंद आचेवर शिजवलेली अस्सल मटण हंडी ग्रेव्ही', 1000.00, 570.00, 'NON_VEG', TRUE),
('Non-Veg – Mutton', 'Mutton Malvani Handi', 'मटण मालवणी हंडी', 'Tender mutton simmered in roasted coconut Malvani handi masala', 'मालवणी वाटणातील चविष्ट मटण मालवणी हंडी', 1000.00, 570.00, 'NON_VEG', TRUE),
('Non-Veg – Mutton', 'Mutton Kadai', 'मटण कडाई', 'Mutton pieces tossed in coarse coriander and chili kadai masala', 'खास कडाई मसाल्यातील मटण कडाई', 1000.00, 570.00, 'NON_VEG', FALSE),
('Non-Veg – Mutton', 'Mutton Hyderabadi Handi', 'मटण हैद्राबादी हंडी', 'Aromatic Hyderabadi spiced mutton handi', 'हैद्राबादी मसाल्यातील शाही मटण हंडी', 1100.00, 560.00, 'NON_VEG', FALSE),
('Non-Veg – Mutton', 'Mutton Sukka', 'मटण सुक्का', 'Dry roasted spiced mutton cooked with onions and traditional masala', 'कांदा व मसाल्यात परतलेले झणझणीत मटण सुक्का', 260.00, NULL, 'NON_VEG', TRUE),
('Non-Veg – Mutton', 'Mutton Fry Plate', 'मटण फ्राय प्लेट', 'Crisp pan-fried spiced mutton plate', 'तव्यावर परतलेली मटण फ्राय प्लेट', 260.00, NULL, 'NON_VEG', FALSE),
('Non-Veg – Mutton', 'Mutton Masala', 'मटण मसाला', 'Rich spiced mutton curry plate', 'मसालेदार मटण मसाला', 270.00, NULL, 'NON_VEG', FALSE),
('Non-Veg – Mutton', 'Mutton Lasooni', 'मटण लसुनी', 'Mutton cooked with generous roasted garlic and spices', 'भाजलेल्या लसणाच्या स्वादातील मटण लसुनी', 260.00, NULL, 'NON_VEG', FALSE),
('Non-Veg – Mutton', 'Mutton Adraki', 'मटण आदरकी', 'Mutton simmered with fresh ginger juliennes and aromatic masala', 'आले व खास मसाल्यांचे मटण आदरकी', 260.00, NULL, 'NON_VEG', FALSE),
('Non-Veg – Mutton', 'Mutton Kolhapuri', 'मटण कोल्हापुरी', 'Fiery Kolhapuri spiced mutton curry', 'झणझणीत कोल्हापूरी मटण', 270.00, NULL, 'NON_VEG', FALSE),
('Non-Veg – Mutton', 'Mutton Kheema', 'मटण खिमा', 'Slow-cooked minced mutton in rich aromatic spices', 'चविष्ट आणि मसालेदार मटण खिमा', 350.00, NULL, 'NON_VEG', FALSE),

-- === PAGE 3: NON-VEG CHICKEN (12 items, first 3 have Half/Full) ===
('Non-Veg – Chicken', 'Chicken Handi Gravy', 'चिकण हंडी ग्रेव्ही', 'Slow-cooked tender chicken in rich traditional handi gravy', 'खास हंडी ग्रेव्हीतील चिकण हंडी', 900.00, 460.00, 'NON_VEG', TRUE),
('Non-Veg – Chicken', 'Chicken Malvani', 'चिकण मालवणी', 'Chicken cooked in authentic Malvani coconut-spice handi', 'मालवणी वाटणातील चिकण मालवणी', 900.00, 460.00, 'NON_VEG', TRUE),
('Non-Veg – Chicken', 'Chicken Hyderabadi Handi', 'चिकण हैद्राबादी हंडी', 'Aromatic Hyderabadi spiced chicken handi', 'हैद्राबादी मसाल्यातील चिकण हंडी', 1000.00, 570.00, 'NON_VEG', FALSE),
('Non-Veg – Chicken', 'Chicken Masala', 'चिकण मसाला', 'Classic homestyle spiced chicken masala', 'पारंपारिक चविष्ट चिकण मसाला', 230.00, NULL, 'NON_VEG', FALSE),
('Non-Veg – Chicken', 'Chicken Do Pyaza', 'चिकण दो प्याजा', 'Chicken cooked with double onions and whole spices', 'दोन प्रकारच्या कांद्यासह चिकण दो प्याजा', 250.00, NULL, 'NON_VEG', FALSE),
('Non-Veg – Chicken', 'Chicken Kolhapuri', 'चिकण कोल्हापूरी', 'Spicy Kolhapuri red chili masala chicken curry', 'झणझणीत कोल्हापूरी चिकण', 240.00, NULL, 'NON_VEG', FALSE),
('Non-Veg – Chicken', 'Chicken Himalaya', 'चिकण हिमालया', 'Chef-special rich green herb and cashew chicken preparation', 'शेफ स्पेशल चिकण हिमालया', 250.00, NULL, 'NON_VEG', FALSE),
('Non-Veg – Chicken', 'Chicken Lasooni', 'चिकण लसुनी', 'Chicken simmered in fragrant roasted garlic masala', 'भाजलेल्या लसणातील चिकण लसुनी', 300.00, NULL, 'NON_VEG', FALSE),
('Non-Veg – Chicken', 'Chicken Adraki', 'चिकण आदरकी', 'Ginger-infused spicy chicken curry', 'आल्याच्या स्वादातील चिकण आदरकी', 300.00, NULL, 'NON_VEG', FALSE),
('Non-Veg – Chicken', 'Chicken Kadai', 'चिकण कडाई', 'Chicken and bell peppers tossed in crushed kadai spices', 'शिमला मिरची व कडाई मसाल्यातील चिकण कडाई', 300.00, NULL, 'NON_VEG', FALSE),
('Non-Veg – Chicken', 'Chicken Fry', 'चिकण फ्राय', 'Crisp pan-fried spiced chicken', 'कुरकुरीत आणि चविष्ट चिकण फ्राय', 250.00, NULL, 'NON_VEG', FALSE),
('Non-Veg – Chicken', 'Chicken Sukka', 'चिकण सुका', 'Dry roasted spicy chicken with onions and coconut masala', 'परतलेले मसालेदार चिकण सुका', 230.00, NULL, 'NON_VEG', FALSE),

-- === PAGE 3: THALI SYSTEM (4 items) ===
('Thali System', 'Mutton Thali', 'मटन थाळी', 'Complete mutton meal with sukka, rassa, bhakri/roti & rice', 'मटण सुक्का, तांबडा-पांढरा रस्सा, भाकरी/रोटी व भात', 350.00, NULL, 'NON_VEG', TRUE),
('Thali System', 'Chicken Thali', 'चिकन थाळी', 'Complete chicken meal with fry/masala, rassa, bhakri/roti & rice', 'चिकण मसाला, रस्सा, भाकरी/रोटी व भात', 350.00, NULL, 'NON_VEG', TRUE),
('Thali System', 'Fish Thali', 'मच्छी थाळी', 'Complete fish meal with fry, curry, bhakri/roti & rice', 'मच्छी फ्राय, मच्छी करी, भाकरी/रोटी व भात', 350.00, NULL, 'NON_VEG', FALSE),
('Thali System', 'Egg Thali', 'अंडा थाळी', 'Complete egg curry meal with bhakri/roti & rice', 'अंडा करी, भाकरी/रोटी व भात', 220.00, NULL, 'NON_VEG', FALSE),

-- === PAGE 3: BIRYANI (4 items) ===
('Biryani', 'Mutton Dum Biryani', 'मटण दम बिर्याणी', 'Slow-cooked saffron basmati rice layered with tender spiced mutton', 'दम शिजवलेली सुगंधी मटण दम बिर्याणी', 330.00, NULL, 'NON_VEG', TRUE),
('Biryani', 'Mutton Biryani', 'मटण बिर्याणी', 'Fragrant basmati rice cooked with spiced mutton', 'चविष्ट मसालेदार मटण बिर्याणी', 300.00, NULL, 'NON_VEG', FALSE),
('Biryani', 'Chicken Biryani', 'चिकण बिर्याणी', 'Aromatic basmati biryani cooked with tender marinated chicken', 'सुगंधी बासमती तांदळाची चिकण बिर्याणी', 280.00, NULL, 'NON_VEG', TRUE),
('Biryani', 'Egg Biryani', 'अंडा बिर्याणी', 'Spiced boiled eggs layered in fragrant biryani rice', 'मसालेदार अंडा बिर्याणी', 220.00, NULL, 'NON_VEG', FALSE),

-- === PAGE 3: FISH (4 items) ===
('Fish', 'Fish Fry', 'मच्छी फ्राय', 'Crispy spiced pan-fried fish fillets', 'कुरकुरीत मसालेदार मच्छी फ्राय', 180.00, NULL, 'NON_VEG', TRUE),
('Fish', 'Fish Tawa', 'मच्छी तवा', 'Griddle-seared fish marinated in coastal spices', 'तव्यावर परतलेली चविष्ट मच्छी तवा', 180.00, NULL, 'NON_VEG', FALSE),
('Fish', 'Fish Curry', 'मच्छी करी', 'Tangy coconut-spiced fish curry', 'पारंपारिक चविष्ट मच्छी करी', 170.00, NULL, 'NON_VEG', FALSE),
('Fish', 'Fish Masala', 'मच्छी मसाला', 'Rich onion-tomato spiced fish masala', 'मसालेदार मच्छी मसाला', 180.00, NULL, 'NON_VEG', FALSE),

-- === PAGE 4: EGG SYSTEM (7 items) ===
('Egg System', 'Egg Curry', 'अंडा करी', 'Boiled eggs simmered in homestyle spiced curry', 'घरगुती रश्श्यातील अंडा करी', 120.00, NULL, 'NON_VEG', FALSE),
('Egg System', 'Egg Masala', 'अंडा मसाला', 'Boiled eggs cooked in thick onion-tomato masala', 'चटकदार कांदा-टोमॅटो ग्रेव्हीतील अंडा मसाला', 160.00, NULL, 'NON_VEG', FALSE),
('Egg System', 'Egg Omelette', 'अंडा ऑम्लेट', 'Fluffy pan-cooked omelette with onions, chili & coriander', 'कांदा, मिरची व कोथिंबीर घातलेले गरमागरम ऑम्लेट', 90.00, NULL, 'NON_VEG', FALSE),
('Egg System', 'Egg Half Fry', 'अंडा हाफ फ्राय', 'Sunny-side-up spiced pan-fried eggs', 'चटकदार अंडा हाफ फ्राय', 90.00, NULL, 'NON_VEG', FALSE),
('Egg System', 'Egg Fry', 'अंडा फ्राय', 'Spiced pan-fried eggs', 'मसालेदार अंडा फ्राय', 90.00, NULL, 'NON_VEG', FALSE),
('Egg System', 'Egg Bhurji', 'अंडा बुर्जी', 'Scrambled eggs sautéed with onions, tomatoes & Indian spices', 'कांदा-टोमॅटोसोबत परतलेली गरमागरम अंडा बुर्जी', 90.00, NULL, 'NON_VEG', FALSE),
('Egg System', 'Egg Boil Plate', 'अंडा बॉईल प्लेट', 'Boiled eggs served with salt and pepper', 'मीठ व मिरी पावडरसह उकडलेल्या अंड्यांची प्लेट', 35.00, NULL, 'NON_VEG', FALSE),

-- === PAGE 4: RICE (8 items, Jeera Rice & Plain Rice have Half/Full) ===
('Rice', 'Veg Biryani', 'व्हेज बिर्याणी', 'Fragrant basmati rice layered with spiced vegetables and herbs', 'मसालेदार भाज्या व सुगंधी बासमती व्हेज बिर्याणी', 220.00, NULL, 'VEG', TRUE),
('Rice', 'Masala Rice', 'मसाला राईस', 'Spiced Maharashtrian-style vegetable masala rice', 'चविष्ट मसालेदार मसाला राईस', 200.00, NULL, 'VEG', FALSE),
('Rice', 'Veg Pulao', 'व्हेज पुलाव', 'Mildly spiced basmati rice cooked with garden vegetables', 'ताज्या भाज्यांसह सुगंधी व्हेज पुलाव', 200.00, NULL, 'VEG', FALSE),
('Rice', 'Ghee Rice', 'घी राईस', 'Fragrant basmati rice sautéed in pure desi ghee & whole spices', 'साजूक तुपातील सुगंधी घी राईस', 200.00, NULL, 'VEG', FALSE),
('Rice', 'Jeera Rice', 'जिरा राईस', 'Steamed basmati rice tempered with roasted cumin seeds', 'जिऱ्याची फोडणी दिलेला सुगंधी जिरा राईस', 150.00, 80.00, 'VEG', FALSE),
('Rice', 'Plain Rice', 'प्लेन राईस', 'Steamed fluffy plain rice', 'गरमागरम साधा प्लेन राईस', 130.00, 70.00, 'VEG', FALSE),
('Rice', 'Dal Khichdi', 'दाल खिचडी', 'Comforting lentil-rice khichdi tempered with ghee and cumin', 'साजूक तुपाची फोडणी दिलेली गरमागरम दाल खिचडी', 200.00, NULL, 'VEG', TRUE),
('Rice', 'Curd Rice', 'कड राईस', 'Cooling yogurt rice tempered with mustard seeds and curry leaves', 'फोडणी दिलेला थंडगार कड राईस (दही भात)', 160.00, NULL, 'VEG', FALSE),

-- === PAGE 4: ROTI (11 items) ===
('Roti', 'Roti', 'रोटी', 'Fresh tandoor-baked wheat roti', 'तंदूरवर भाजलेली गरमागरम रोटी', 20.00, NULL, 'VEG', FALSE),
('Roti', 'Butter Roti', 'बटर रोटी', 'Tandoor-baked wheat roti brushed with butter', 'लोणी लावलेली गरमागरम बटर रोटी', 25.00, NULL, 'VEG', FALSE),
('Roti', 'Butter Naan', 'बटर नान', 'Soft tandoori naan brushed with cultured butter', 'लोणी लावलेला मऊ बटर नान', 50.00, NULL, 'VEG', TRUE),
('Roti', 'Butter Kulcha', 'बटर कुलचा', 'Fluffy tandoori kulcha topped with butter', 'मऊ आणि चविष्ट बटर कुलचा', 70.00, NULL, 'VEG', FALSE),
('Roti', 'Butter Paratha', 'बटर पराठा', 'Layered flaky tandoori paratha with butter', 'लोणी लावलेला खुसखुशीत बटर पराठा', 70.00, NULL, 'VEG', FALSE),
('Roti', 'Aloo Paratha', 'आलू पराठा', 'Whole-wheat paratha stuffed with spiced mashed potatoes', 'मसालेदार बटाटा स्टफिंगचा आलू पराठा', 80.00, NULL, 'VEG', FALSE),
('Roti', 'Plain Paratha', 'प्लेन पराठा', 'Crisp layered plain wheat paratha', 'खुसखुशीत प्लेन पराठा', 60.00, NULL, 'VEG', FALSE),
('Roti', 'Chapati', 'चपाती', 'Soft homestyle wheat chapati', 'मऊ घरगुती गव्हाची चपाती', 20.00, NULL, 'VEG', FALSE),
('Roti', 'Jowar Bhakri', 'ज्वारी भाकरी', 'Traditional hand-patted jowar millet bhakri', 'अस्सल गावरान ज्वारीची भाकरी', 20.00, NULL, 'VEG', FALSE),
('Roti', 'Makka Bhakri', 'मका भाकरी', 'Traditional maize flour bhakri', 'चविष्ट मक्याची भाकरी', 20.00, NULL, 'VEG', FALSE),
('Roti', 'Bajra Bhakri', 'बाजरी भाकरी', 'Traditional pearl millet bhakri', 'गरमागरम बाजरीची भाकरी', 20.00, NULL, 'VEG', FALSE);

-- === PAGE 4: COLD DRINKS (6 items, 5 have Option 1 / Option 2 prices without printed sizes) ===
INSERT INTO official_menu_stage (category_name, name_en, name_mr, desc_en, desc_mr, price_full, price_half, half_option_label, full_option_label, dietary_type, featured) VALUES
('Cold Drinks', 'Thums Up', 'थम्सअप', 'Chilled Thums Up soft drink', 'थंडगार थम्सअप', 50.00, 25.00, 'Option 1', 'Option 2', 'VEG', FALSE),
('Cold Drinks', 'Sprite', 'स्प्राईट', 'Chilled Sprite lemon-lime soft drink', 'थंडगार स्प्राईट', 50.00, 25.00, 'Option 1', 'Option 2', 'VEG', FALSE),
('Cold Drinks', 'Soda', 'सोडा', 'Chilled sparkling club soda', 'थंडगार सोडा', 40.00, 20.00, 'Option 1', 'Option 2', 'VEG', FALSE),
('Cold Drinks', 'Sting', 'स्टींग', 'Chilled Sting energy drink', 'थंडगार स्टींग एनर्जी ड्रिंक', 50.00, 25.00, 'Option 1', 'Option 2', 'VEG', FALSE),
('Cold Drinks', 'Water Bottle', 'पाणी बॉटल', 'Sealed packaged drinking water bottle', 'सीलबंद पिण्याची पाणी बॉटल', 25.00, 20.00, 'Option 1', 'Option 2', 'VEG', FALSE),
('Cold Drinks', 'Jeera Soda', 'जिरा सोडा', 'Chilled spiced cumin jeera soda', 'थंडगार चटकदार जिरा सोडा', 20.00, NULL, NULL, NULL, 'VEG', FALSE);

-- Update existing matching items by English or Marathi name (avoids duplicates & works in PostgreSQL + H2)
UPDATE menu_items m
SET category_id = (SELECT c.id FROM official_menu_stage s JOIN menu_categories c ON c.name = s.category_name WHERE LOWER(m.name) = LOWER(s.name_en) OR m.name_mr = s.name_mr LIMIT 1),
    name = (SELECT s.name_en FROM official_menu_stage s WHERE LOWER(m.name) = LOWER(s.name_en) OR m.name_mr = s.name_mr LIMIT 1),
    name_mr = (SELECT s.name_mr FROM official_menu_stage s WHERE LOWER(m.name) = LOWER(s.name_en) OR m.name_mr = s.name_mr LIMIT 1),
    description = (SELECT s.desc_en FROM official_menu_stage s WHERE LOWER(m.name) = LOWER(s.name_en) OR m.name_mr = s.name_mr LIMIT 1),
    description_mr = (SELECT s.desc_mr FROM official_menu_stage s WHERE LOWER(m.name) = LOWER(s.name_en) OR m.name_mr = s.name_mr LIMIT 1),
    price = (SELECT s.price_full FROM official_menu_stage s WHERE LOWER(m.name) = LOWER(s.name_en) OR m.name_mr = s.name_mr LIMIT 1),
    half_price = (SELECT s.price_half FROM official_menu_stage s WHERE LOWER(m.name) = LOWER(s.name_en) OR m.name_mr = s.name_mr LIMIT 1),
    half_option_label = (SELECT s.half_option_label FROM official_menu_stage s WHERE LOWER(m.name) = LOWER(s.name_en) OR m.name_mr = s.name_mr LIMIT 1),
    full_option_label = (SELECT s.full_option_label FROM official_menu_stage s WHERE LOWER(m.name) = LOWER(s.name_en) OR m.name_mr = s.name_mr LIMIT 1),
    dietary_type = (SELECT s.dietary_type FROM official_menu_stage s WHERE LOWER(m.name) = LOWER(s.name_en) OR m.name_mr = s.name_mr LIMIT 1),
    available = TRUE,
    featured = (SELECT s.featured FROM official_menu_stage s WHERE LOWER(m.name) = LOWER(s.name_en) OR m.name_mr = s.name_mr LIMIT 1)
WHERE EXISTS (
    SELECT 1 FROM official_menu_stage s WHERE LOWER(m.name) = LOWER(s.name_en) OR m.name_mr = s.name_mr
);

-- Insert remaining official dishes that do not yet exist
INSERT INTO menu_items (category_id, name, name_mr, description, description_mr, price, half_price, half_option_label, full_option_label, dietary_type, available, preparation_time_mins, featured)
SELECT c.id, s.name_en, s.name_mr, s.desc_en, s.desc_mr, s.price_full, s.price_half, s.half_option_label, s.full_option_label, s.dietary_type, TRUE, 15, s.featured
FROM official_menu_stage s
JOIN menu_categories c ON c.name = s.category_name
WHERE NOT EXISTS (
    SELECT 1 FROM menu_items m WHERE LOWER(m.name) = LOWER(s.name_en) OR m.name_mr = s.name_mr
);

DROP TABLE official_menu_stage;
