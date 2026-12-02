-- Trusted product database: 9 product groups, one row per barcode variant.
-- batch_no / mfg_date / exp_date are left NULL on purpose: they differ pack to pack.
-- Fill them in from the real pack (UPDATE products SET batch_no=..., exp_date=... WHERE barcode=...).
USE authentiscan;

INSERT INTO products (barcode, brand, product_name, category) VALUES
('8906087779032', 'Mamaearth', 'Rice Dewy Bright Face Wash 100 ml', 'cosmetics'),
('8906120589161', 'Pilgrim', 'Advanced Hair Growth Serum 30 ml', 'cosmetics'),
('8906120581509', 'Pilgrim', 'Advanced Hair Growth Serum (variant to confirm)', 'cosmetics'),
('8906005274151', 'Cetaphil', 'Moisturising Cream 80 g', 'cosmetics'),
('8906005275196', 'Cetaphil', 'Moisturising Cream 453 g jar', 'cosmetics'),
('8906005274052', 'Cetaphil', 'Moisturising Cream (variant to confirm)', 'cosmetics'),
('8904506600004', 'Cetaphil', 'Moisturising product (variant to confirm)', 'cosmetics'),
('8904506600080', 'Cetaphil', 'Moisturising Lotion (variant to confirm)', 'cosmetics'),
('8909106061798', 'Simple', 'Refreshing Facial Wash', 'cosmetics'),
('8909106061781', 'Simple', 'Refreshing Facial Wash (size to confirm)', 'cosmetics'),
('8909106054165', 'Simple', 'Refreshing Facial Wash (size to confirm)', 'cosmetics'),
('8909106088023', 'Simple', 'Refreshing Facial Wash / Hydrating Light Moisturiser', 'cosmetics'),
('8901030979439', 'Simple', 'Refreshing Facial Wash (variant to confirm)', 'cosmetics'),
('5011451103870', 'Simple', 'Refreshing Facial Wash (UK pack)', 'cosmetics'),
('5011451103863', 'Simple', 'Refreshing Facial Wash (UK pack)', 'cosmetics'),
('8906087775645', 'The Derma Co', 'Face Serum 30 ml (variant to confirm)', 'cosmetics'),
('8904417311495', 'The Derma Co', 'Face Serum (variant to confirm)', 'cosmetics'),
('8904417318180', 'The Derma Co', 'Face Serum (variant to confirm)', 'cosmetics'),
('8904362513425', 'The Derma Co', 'Face Serum carton (variant to confirm)', 'cosmetics'),
('4005900138842', 'Nivea', 'Nourishing Body Milk (size to confirm)', 'cosmetics'),
('4005808198900', 'Nivea', 'Nourishing Body Milk (size to confirm)', 'cosmetics'),
('8909106035850', 'Dove', 'Hair care shampoo (variant to confirm)', 'cosmetics'),
('8909106037496', 'Dove', 'Hair care shampoo (variant to confirm)', 'cosmetics'),
('8712561488297', 'Dove', 'Shampoo & conditioner (EU pack)', 'cosmetics'),
('8901030715075', 'Dove', 'Beauty bathing bar, value pack of 3', 'cosmetics'),
('8906147701706', 'Dot & Key', 'Blueberry Hydrate Barrier Repair Sunscreen SPF 50+ 50 g', 'cosmetics'),
('8906147702963', 'Dot & Key', 'Blueberry Hydrate Barrier Repair Sunscreen (size to confirm)', 'cosmetics'),
('8906147700273', 'Dot & Key', 'Blueberry Hydrate Barrier Repair Sunscreen (size to confirm)', 'cosmetics'),
('761373009174', 'Ghar Soaps', 'Magic Bathing Bar 200 g (2 x 100 g)', 'cosmetics'),
('761373009167', 'Ghar Soaps', 'Magic Soap (variant to confirm)', 'cosmetics'),
('761373009181', 'Ghar Soaps', 'Magic Soap (variant to confirm)', 'cosmetics'),
('761373009136', 'Ghar Soaps', 'Magic Soap (variant to confirm)', 'cosmetics'),
('761373009372', 'Ghar Soaps', 'Magic Soap (variant to confirm)', 'cosmetics'),
('8929991738544', 'Ghar Soaps', 'Magic Soap (variant to confirm)', 'cosmetics'),
('8929991741728', 'Ghar Soaps', 'Magic Soap (3 pieces, variant to confirm)', 'cosmetics')
ON DUPLICATE KEY UPDATE brand=VALUES(brand), product_name=VALUES(product_name), category=VALUES(category);
