-- Roles
INSERT INTO roles (name, description) VALUES
    ('ROLE_ADMIN', 'Platform administrator with full management permissions'),
    ('ROLE_CUSTOMER', 'Registered storefront customer')
ON CONFLICT (name) DO NOTHING;

-- Categories A - G
INSERT INTO categories (code, name, slug, description, image_url, display_order, active) VALUES
    ('A', 'Dehydrated Vegetable Powders', 'dehydrated-vegetable-powders',
     'Finely milled vegetable powders prepared for convenient everyday cooking, seasoning, and food formulation.',
     '/images/cat-vegetable-powders.jpg', 1, TRUE),
    ('B', 'Dehydrated Vegetable Flakes', 'dehydrated-vegetable-flakes',
     'Carefully dried vegetable flakes designed for easy storage and effortless culinary use.',
     '/images/cat-vegetable-flakes.jpg', 2, TRUE),
    ('C', 'Dehydrated Fruit Powders', 'dehydrated-fruit-powders',
     'Fruit powders prepared to bring natural colour and flavour into beverages, desserts, and kitchen blends.',
     '/images/cat-fruit-powders.jpg', 3, TRUE),
    ('D', 'Dried Fruits', 'dried-fruits',
     'Solar-dried and dehydrated fruit slices crafted for mindful snacking and pantry versatility.',
     '/images/cat-dried-fruits.jpg', 4, TRUE),
    ('E', 'Dried Vegetables', 'dried-vegetables',
     'Thoughtfully dehydrated whole and sliced vegetables with crisp texture and dependable shelf convenience.',
     '/images/cat-dried-vegetables.jpg', 5, TRUE),
    ('F', 'Oil-Free Dehydrated Namkeen', 'oil-free-dehydrated-namkeen',
     'Crunchy savoury snack blends developed as lighter everyday snacking options.',
     '/images/cat-namkeen.jpg', 6, TRUE),
    ('G', 'Dry Fruits and Nuts', 'dry-fruits-and-nuts',
     'Classic pantry nuts and raisins selected for everyday snacking, cooking, and bulk supply.',
     '/images/cat-dry-fruits.jpg', 7, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- Proposed SKUs seeded strictly as DRAFT (not purchasable, no fabricated prices or technical claims)
WITH cat AS (SELECT id, code FROM categories)
INSERT INTO products (category_id, name, slug, short_description, description, status, is_featured, is_bestseller, is_new_arrival, technical_info_approved)
SELECT c.id, p.name, p.slug, p.short_desc, p.long_desc, 'DRAFT', FALSE, FALSE, FALSE, FALSE
FROM (VALUES
    -- Category A
    ('A', 'Beetroot Powder', 'beetroot-powder', 'Proposed dehydrated beetroot powder SKU awaiting final specifications and pricing.', NULL),
    ('A', 'Carrot Powder', 'carrot-powder', 'Proposed dehydrated carrot powder SKU awaiting final specifications and pricing.', NULL),
    ('A', 'Spinach Powder', 'spinach-powder', 'Proposed dehydrated spinach powder SKU awaiting final specifications and pricing.', NULL),
    ('A', 'Tomato Powder', 'tomato-powder', 'Proposed dehydrated tomato powder SKU awaiting final specifications and pricing.', NULL),
    ('A', 'Onion Powder', 'onion-powder', 'Proposed dehydrated onion powder SKU awaiting final specifications and pricing.', NULL),
    ('A', 'Garlic Powder', 'garlic-powder', 'Proposed dehydrated garlic powder SKU awaiting final specifications and pricing.', NULL),
    -- Category B
    ('B', 'Onion Flakes', 'onion-flakes', 'Proposed dehydrated onion flakes SKU awaiting final specifications and pricing.', NULL),
    ('B', 'Garlic Flakes', 'garlic-flakes', 'Proposed dehydrated garlic flakes SKU awaiting final specifications and pricing.', NULL),
    ('B', 'Carrot Flakes', 'carrot-flakes', 'Proposed dehydrated carrot flakes SKU awaiting final specifications and pricing.', NULL),
    ('B', 'Mixed Vegetable Flakes', 'mixed-vegetable-flakes', 'Proposed mixed dehydrated vegetable flakes SKU awaiting final specifications and pricing.', NULL),
    -- Category C
    ('C', 'Mango Powder', 'mango-powder', 'Proposed dehydrated mango powder SKU awaiting final specifications and pricing.', NULL),
    ('C', 'Banana Powder', 'banana-powder', 'Proposed dehydrated banana powder SKU awaiting final specifications and pricing.', NULL),
    ('C', 'Pineapple Powder', 'pineapple-powder', 'Proposed dehydrated pineapple powder SKU awaiting final specifications and pricing.', NULL),
    -- Category D
    ('D', 'Dried Mango', 'dried-mango', 'Proposed dried mango SKU awaiting final specifications and pricing.', NULL),
    ('D', 'Dried Banana', 'dried-banana', 'Proposed dried banana SKU awaiting final specifications and pricing.', NULL),
    ('D', 'Dried Pineapple', 'dried-pineapple', 'Proposed dried pineapple SKU awaiting final specifications and pricing.', NULL),
    -- Category E
    ('E', 'Dried Carrot', 'dried-carrot', 'Proposed dehydrated carrot slices SKU awaiting final specifications and pricing.', NULL),
    ('E', 'Dried Beetroot', 'dried-beetroot', 'Proposed dried beetroot slices SKU awaiting final specifications and pricing.', NULL),
    ('E', 'Dried Okra', 'dried-okra', 'Proposed dehydrated okra slices SKU awaiting final specifications and pricing.', NULL),
    ('E', 'Mixed Dried Vegetables', 'mixed-dried-vegetables', 'Proposed mixed dehydrated vegetables SKU awaiting final specifications and pricing.', NULL),
    -- Category F
    ('F', 'Masala Vegetable Crunch', 'masala-vegetable-crunch', 'Proposed oil-free dehydrated snack SKU awaiting final specifications and pricing.', NULL),
    ('F', 'Spiced Chickpea Crunch', 'spiced-chickpea-crunch', 'Proposed oil-free spiced chickpea snack SKU awaiting final specifications and pricing.', NULL),
    ('F', 'Mixed Veg Namkeen', 'mixed-veg-namkeen', 'Proposed oil-free mixed vegetable namkeen SKU awaiting final specifications and pricing.', NULL),
    -- Category G
    ('G', 'Almonds', 'almonds', 'Proposed almonds SKU awaiting final specifications and pricing.', NULL),
    ('G', 'Cashews', 'cashews', 'Proposed cashews SKU awaiting final specifications and pricing.', NULL),
    ('G', 'Raisins', 'raisins', 'Proposed raisins SKU awaiting final specifications and pricing.', NULL),
    ('G', 'Pistachios', 'pistachios', 'Proposed pistachios SKU awaiting final specifications and pricing.', NULL),
    ('G', 'Mixed Dry Fruits', 'mixed-dry-fruits', 'Proposed mixed dry fruits SKU awaiting final specifications and pricing.', NULL)
) AS p(cat_code, name, slug, short_desc, long_desc)
JOIN cat c ON c.code = p.cat_code
ON CONFLICT (slug) DO NOTHING;

-- Attach studio preview imagery to seeded draft products (individual hero photos where generated, category studio photo otherwise)
INSERT INTO product_images (product_id, image_url, storage_provider, alt_text, is_primary, display_order)
SELECT p.id,
       CASE
           WHEN p.slug = 'dried-beetroot' THEN '/images/prod-beetroot.jpg'
           WHEN p.slug = 'dried-okra' THEN '/images/prod-okra.jpg'
           WHEN p.slug = 'dried-carrot' THEN '/images/prod-carrot.jpg'
           WHEN p.slug = 'beetroot-powder' THEN '/images/prod-beetroot.jpg'
           WHEN c.code = 'A' THEN '/images/cat-vegetable-powders.jpg'
           WHEN c.code = 'B' THEN '/images/cat-vegetable-flakes.jpg'
           WHEN c.code = 'C' THEN '/images/cat-fruit-powders.jpg'
           WHEN c.code = 'D' THEN '/images/cat-dried-fruits.jpg'
           WHEN c.code = 'E' THEN '/images/cat-dried-vegetables.jpg'
           WHEN c.code = 'F' THEN '/images/cat-namkeen.jpg'
           ELSE '/images/cat-dry-fruits.jpg'
       END,
       'LOCAL_STATIC',
       p.name || ' studio photograph',
       TRUE,
       0
FROM products p
JOIN categories c ON c.id = p.category_id
WHERE NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id);

-- Editable business, shipping, tax and order rule settings (no fabricated official contact details)
INSERT INTO business_settings (setting_key, setting_value, setting_group, description) VALUES
    ('business_name', 'NutriHarvest', 'BUSINESS', 'Public brand name'),
    ('business_tagline', 'Nature preserved. Goodness delivered.', 'BUSINESS', 'Brand tagline'),
    ('business_email', 'hello@nutriharvest.example', 'CONTACT', 'Official business email (placeholder until confirmed)'),
    ('business_phone', 'To be confirmed', 'CONTACT', 'Official business phone number'),
    ('whatsapp_number', '', 'CONTACT', 'WhatsApp number in international format without + (e.g. 919876543210)'),
    ('business_address', 'Official business address to be confirmed', 'CONTACT', 'Registered/office address'),
    ('instagram_url', '', 'SOCIAL', 'Instagram profile URL'),
    ('facebook_url', '', 'SOCIAL', 'Facebook page URL'),
    ('linkedin_url', '', 'SOCIAL', 'LinkedIn page URL'),
    ('youtube_url', '', 'SOCIAL', 'YouTube channel URL'),
    ('flat_shipping_fee', '60.00', 'SHIPPING', 'Default flat shipping charge in INR when below free threshold'),
    ('free_shipping_threshold', '999.00', 'SHIPPING', 'Order subtotal in INR qualifying for free standard shipping'),
    ('express_shipping_fee', '140.00', 'SHIPPING', 'Express shipping charge in INR'),
    ('default_tax_rate', '5.00', 'TAX', 'Default GST/tax percentage applied when variant product tax_rate is unset'),
    ('cod_enabled', 'true', 'PAYMENT', 'Enable Cash on Delivery checkout option'),
    ('cancellable_statuses', 'ORDER_PLACED,PAYMENT_CONFIRMED,PROCESSING', 'ORDER_RULES', 'Comma-separated order statuses customers may cancel'),
    ('brand_story_note', 'Process steps are presented as an editable brand-story overview until manufacturing details are finalised.', 'CONTENT', 'Editorial transparency note')
ON CONFLICT (setting_key) DO NOTHING;

-- Initial homepage hero banner
INSERT INTO homepage_banners (
    title, subtitle, supporting_text, image_url,
    primary_cta_label, primary_cta_href, secondary_cta_label, secondary_cta_href,
    display_order, active
)
SELECT
    'Nature preserved. Goodness delivered.',
    'Discover a convenient world of dehydrated fruits, vegetables, powders, flakes and delicious snacks.',
    'Explore thoughtfully processed food products for everyday cooking, snacking and food manufacturing.',
    '/images/hero-editorial.jpg',
    'Shop Products', '/shop',
    'Wholesale Enquiry', '/wholesale',
    0, TRUE
WHERE NOT EXISTS (SELECT 1 FROM homepage_banners);

-- Email notification templates
INSERT INTO email_templates (template_key, subject, body_html, description) VALUES
    ('ORDER_CONFIRMATION', 'NutriHarvest – Order {{orderNumber}} received',
     '<h2>Thank you for your order, {{customerName}}</h2><p>Your order <strong>{{orderNumber}}</strong> for INR {{totalAmount}} has been placed.</p>',
     'Sent when a customer places a new order'),
    ('PAYMENT_CONFIRMED', 'NutriHarvest – Payment confirmed for {{orderNumber}}',
     '<h2>Payment Confirmed</h2><p>We have received payment for order <strong>{{orderNumber}}</strong>. We will notify you once it ships.</p>',
     'Sent after Razorpay payment verification succeeds'),
    ('SHIPMENT_UPDATE', 'NutriHarvest – Your order {{orderNumber}} has shipped',
     '<h2>Shipment Update</h2><p>Order <strong>{{orderNumber}}</strong> has been shipped via {{shippingProvider}}. Tracking number: <strong>{{trackingNumber}}</strong>.</p>',
     'Sent when admin adds shipment tracking details'),
    ('ORDER_DELIVERED', 'NutriHarvest – Order {{orderNumber}} delivered',
     '<h2>Order Delivered</h2><p>Your order <strong>{{orderNumber}}</strong> has been marked delivered. We hope you enjoy your NutriHarvest products.</p>',
     'Sent when an order is marked delivered'),
    ('WHOLESALE_QUOTATION', 'NutriHarvest – Quotation {{quoteNumber}} for your enquiry',
     '<h2>Bulk Quotation</h2><p>We have prepared quotation <strong>{{quoteNumber}}</strong> for INR {{amount}} regarding your enquiry {{referenceNumber}}.</p>',
     'Sent when admin issues a wholesale quotation')
ON CONFLICT (template_key) DO NOTHING;
