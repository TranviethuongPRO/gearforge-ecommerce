-- ============================================================================
-- GearForge Seed Data: Admin Account, Categories, Brands, 12 Products, Variants & Images
-- ============================================================================

-- 1. Seed default ADMIN account (admin@gearforge.vn / Admin@123)
INSERT INTO users (email, password_hash, full_name, phone, role, is_active)
VALUES (
    'admin@gearforge.vn',
    '$2a$10$NGaTQN7cu.ulSKPMvIfMc.WVojiWdJAFHRlXhsU08f0TyOOoBRfRS',
    'GearForge Admin',
    '0901234567',
    'ADMIN',
    TRUE
)
ON CONFLICT (email) DO NOTHING;

-- 2. Seed 5 Categories
INSERT INTO categories (name, slug, description, image_url, display_order)
VALUES
    ('Bàn phím cơ', 'ban-phim-co', 'Bàn phím cơ Custom, Hot-swap, Hall Effect Rapid Trigger cho game thủ và lập trình viên.', 'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=900&q=80', 1),
    ('Chuột Gaming', 'chuot-gaming', 'Chuột Gaming siêu nhẹ, cảm biến flagship, polling rate lên đến 8000Hz.', 'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=900&q=80', 2),
    ('Tai nghe', 'tai-nghe', 'Tai nghe Gaming không dây độ trễ thấp, âm thanh không gian chuẩn phòng thu.', 'https://images.unsplash.com/photo-1599669454699-248893623440?auto=format&fit=crop&w=900&q=80', 3),
    ('Màn hình', 'man-hinh', 'Màn hình Gaming OLED & Fast IPS tần số quét cao 180Hz – 360Hz, độ trễ 0.03ms.', 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80', 4),
    ('Phụ kiện', 'phu-kien', 'Lót chuột Esports, cáp custom coiled, kê tay công thái học và phụ kiện góc máy.', 'https://images.unsplash.com/photo-1616588589676-62b3bd4ff6d2?auto=format&fit=crop&w=900&q=80', 5)
ON CONFLICT (slug) DO NOTHING;

-- 3. Seed 6 Brands
INSERT INTO brands (name, slug, logo_url, description)
VALUES
    ('Logitech G', 'logitech-g', NULL, 'Thương hiệu Gaming Gear hàng đầu Thụy Sĩ với công nghệ LIGHTSPEED và cảm biến HERO 2.'),
    ('Razer', 'razer', NULL, 'For Gamers. By Gamers. Tiên phong trong chuột siêu nhẹ, switch quang học và hệ sinh thái Chroma.'),
    ('Keychron', 'keychron', NULL, 'Bàn phím cơ Custom nhôm CNC hỗ trợ QMK/VIA mượt mà cho cả Windows và macOS.'),
    ('Wooting', 'wooting', NULL, 'Nhà tiên phong bàn phím từ tính Hall Effect với công nghệ Rapid Trigger đình đám trong Esports.'),
    ('ASUS ROG', 'asus-rog', NULL, 'Republic of Gamers — màn hình OLED, bàn phím custom và thiết bị thi đấu chuyên nghiệp.'),
    ('SteelSeries', 'steelseries', NULL, 'Thương hiệu Đan Mạch nổi tiếng với tai nghe Arctis và bàn di chuột QcK chuẩn giải đấu.')
ON CONFLICT (slug) DO NOTHING;

-- 4. Seed 12 Realistic Gaming Gear Products
INSERT INTO products (id, category_id, brand_id, name, slug, short_description, description, specs, thumbnail_url, status, is_featured, created_at)
VALUES
    (
        '11111111-1111-1111-1111-000000000001',
        (SELECT id FROM categories WHERE slug = 'ban-phim-co'),
        (SELECT id FROM brands WHERE slug = 'wooting'),
        'Wooting 60HE+ Rapid Trigger',
        'wooting-60he-plus',
        'Bàn phím từ tính Hall Effect 60% với Rapid Trigger siêu nhạy 0.1mm và polling rate 8000Hz.',
        'Wooting 60HE+ là chuẩn mực của bàn phím thi đấu FPS chuyên nghiệp. Trang bị switch Lekker từ tính cho phép tùy chỉnh điểm nhận phím từ 0.1mm đến 4.0mm, hỗ trợ Rapid Trigger, SOCD/Rappy Snappy và cấu hình trực tiếp trên trình duyệt qua Wootility mà không cần cài phần mềm nền.',
        '{"layout": "60% (61 phím)", "switch": "Lekker Linear60 / L45 (Hall Effect)", "polling_rate": "8000Hz (Tachyon Mode)", "actuation_range": "0.1mm – 4.0mm", "connection": "USB-C tháo rời", "keycaps": "Double-shot PBT", "weight": "605g"}'::jsonb,
        'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=900&q=80',
        'ACTIVE',
        TRUE,
        NOW() - INTERVAL '1 day'
    ),
    (
        '11111111-1111-1111-1111-000000000002',
        (SELECT id FROM categories WHERE slug = 'ban-phim-co'),
        (SELECT id FROM brands WHERE slug = 'keychron'),
        'Keychron Q1 Pro QMK/VIA Wireless',
        'keychron-q1-pro',
        'Bàn phím cơ 75% full nhôm CNC 6063, kết nối không dây Bluetooth 5.1, Gasket Mount êm ái.',
        'Keychron Q1 Pro mang lại trải nghiệm gõ chuẩn custom ngay khi mở hộp với khung nhôm CNC nguyên khối, cấu trúc Double-Gasket Mount, foam tiêu âm nhiều lớp và núm xoay kim loại lập trình được qua QMK/VIA.',
        '{"layout": "75% (81 phím + Núm xoay)", "switch": "Keychron K Pro (Hot-swap 5-pin)", "polling_rate": "1000Hz (Wired) / 90Hz (BT)", "connection": "Bluetooth 5.1 / USB-C", "case_material": "Nhôm CNC 6063", "battery": "4000mAh", "weight": "1736g"}'::jsonb,
        'https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?auto=format&fit=crop&w=900&q=80',
        'ACTIVE',
        TRUE,
        NOW() - INTERVAL '2 days'
    ),
    (
        '11111111-1111-1111-1111-000000000003',
        (SELECT id FROM categories WHERE slug = 'ban-phim-co'),
        (SELECT id FROM brands WHERE slug = 'asus-rog'),
        'ASUS ROG Azoth Wireless 75%',
        'asus-rog-azoth-wireless',
        'Bàn phím cơ Gaming 75% tích hợp màn hình OLED 2 inch, 3 chế độ kết nối và bộ kit lube switch đi kèm.',
        'ASUS ROG Azoth kết hợp hiệu năng không dây SpeedNova độ trễ siêu thấp với chất lượng hoàn thiện của bàn phím custom. Màn hình OLED hiển thị thông số hệ thống, animation tùy chỉnh và pin lên đến 2000 giờ.',
        '{"layout": "75% + Màn hình OLED 2 inch", "switch": "ROG NX Snow / Storm (Hot-swap)", "polling_rate": "1000Hz Wireless SpeedNova", "connection": "2.4GHz / Bluetooth 5.1 / USB-C", "mounting": "Silicone Gasket Mount", "keycaps": "ROG PBT Doubleshot", "weight": "1186g"}'::jsonb,
        'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80',
        'ACTIVE',
        FALSE,
        NOW() - INTERVAL '3 days'
    ),
    (
        '11111111-1111-1111-1111-000000000004',
        (SELECT id FROM categories WHERE slug = 'chuot-gaming'),
        (SELECT id FROM brands WHERE slug = 'logitech-g'),
        'Logitech G Pro X Superlight 2',
        'logitech-g-pro-x-superlight-2',
        'Chuột Esports không dây 60g với cảm biến HERO 2 44.000 DPI, switch lai quang học LIGHTFORCE.',
        'Logitech G Pro X Superlight 2 là sự lựa chọn hàng đầu của tuyển thủ chuyên nghiệp toàn cầu. Cảm biến HERO 2 theo dõi chính xác ở 888 IPS, polling rate không dây 8000Hz, thời lượng pin 95 giờ và sạc USB-C tiện lợi.',
        '{"sensor": "HERO 2 (44.000 DPI)", "weight": "60g", "polling_rate": "8000Hz LIGHTSPEED", "switch": "LIGHTFORCE Hybrid Optical-Mechanical", "connection": "LIGHTSPEED 2.4GHz / USB-C", "battery": "95 giờ", "feet": "100% PTFE không phụ gia"}'::jsonb,
        'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=900&q=80',
        'ACTIVE',
        TRUE,
        NOW() - INTERVAL '4 days'
    ),
    (
        '11111111-1111-1111-1111-000000000005',
        (SELECT id FROM categories WHERE slug = 'chuot-gaming'),
        (SELECT id FROM brands WHERE slug = 'razer'),
        'Razer Viper V3 Pro',
        'razer-viper-v3-pro',
        'Chuột Gaming siêu nhẹ 54g, cảm biến Focus Pro 35K Gen-2 kèm dongle HyperPolling 8000Hz trong hộp.',
        'Razer Viper V3 Pro được thiết kế lại form đối xứng hoàn hảo cho kiểu cầm Claw và Fingertip, phủ lớp nhám mịn bám tay, cảm biến quang học 35.000 DPI chuẩn xác đến từng pixel và dongle 8K đi kèm sẵn.',
        '{"sensor": "Focus Pro 35K Optical Gen-2", "weight": "54g (Đen) / 55g (Trắng)", "polling_rate": "8000Hz HyperPolling", "switch": "Razer Optical Gen-3 (90M clicks)", "connection": "HyperSpeed 2.4GHz / USB-C", "battery": "95 giờ (1000Hz)", "dpi": "35.000 DPI"}'::jsonb,
        'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=900&q=80',
        'ACTIVE',
        TRUE,
        NOW() - INTERVAL '5 days'
    ),
    (
        '11111111-1111-1111-1111-000000000006',
        (SELECT id FROM categories WHERE slug = 'chuot-gaming'),
        (SELECT id FROM brands WHERE slug = 'asus-rog'),
        'ASUS ROG Harpe Ace Aim Lab Edition',
        'asus-rog-harpe-ace',
        'Chuột không dây 54g phát triển cùng Aim Lab, vỏ nylon sinh học siêu bền và 3 chế độ kết nối.',
        'ASUS ROG Harpe Ace Aim Lab Edition sở hữu cảm biến ROG AimPoint 36.000 DPI với sai số lệch dưới 1%, kết nối 3 mode linh hoạt (2.4GHz SpeedNova, Bluetooth, dây Paracord) và phần mềm Aim Lab Settings Optimizer.',
        '{"sensor": "ROG AimPoint 36.000 DPI", "weight": "54g", "polling_rate": "1000Hz (4000Hz với Booster)", "switch": "ROG Micro Switch (70M clicks)", "connection": "2.4GHz SpeedNova / Bluetooth / USB-C", "battery": "90 giờ", "dpi": "36.000 DPI"}'::jsonb,
        'https://images.unsplash.com/photo-1563297007-0686b7003af7?auto=format&fit=crop&w=900&q=80',
        'ACTIVE',
        FALSE,
        NOW() - INTERVAL '6 days'
    ),
    (
        '11111111-1111-1111-1111-000000000007',
        (SELECT id FROM categories WHERE slug = 'tai-nghe'),
        (SELECT id FROM brands WHERE slug = 'steelseries'),
        'SteelSeries Arctis Nova Pro Wireless',
        'steelseries-arctis-nova-pro-wireless',
        'Tai nghe Gaming flagship chống ồn chủ động ANC, 2 pin thay nóng vô tận kèm Base Station OLED.',
        'SteelSeries Arctis Nova Pro Wireless mang đến hệ thống âm thanh Nova Pro Acoustic chuẩn Hi-Res, chống ồn chủ động 4 micro, kết nối song song 2.4GHz + Bluetooth và hệ thống pin kép Infinity Power thay nóng trong 8 giây.',
        '{"driver": "40mm Neodymium Hi-Res", "anc": "Active Noise Cancellation (4-Mic Hybrid)", "connection": "2.4GHz Dual-USB + Bluetooth 5.0", "battery": "Pin kép thay nóng (44 giờ tổng)", "microphone": "ClearCast Gen 2 AI Noise Cancelling", "weight": "338g"}'::jsonb,
        'https://images.unsplash.com/photo-1599669454699-248893623440?auto=format&fit=crop&w=900&q=80',
        'ACTIVE',
        TRUE,
        NOW() - INTERVAL '7 days'
    ),
    (
        '11111111-1111-1111-1111-000000000008',
        (SELECT id FROM categories WHERE slug = 'tai-nghe'),
        (SELECT id FROM brands WHERE slug = 'logitech-g'),
        'Logitech G Pro X 2 Lightspeed',
        'logitech-g-pro-x-2-lightspeed',
        'Tai nghe thi đấu không dây với màng loa Graphene 50mm cho độ chi tiết tiếng bước chân vượt trội.',
        'Được chế tạo cùng các tuyển thủ Esports, Logitech G Pro X 2 Lightspeed sử dụng driver Graphene 50mm siêu nhẹ giảm méo tiếng, hỗ trợ DTS Headphone:X 2.0, khung nhôm thép bền bỉ và pin 50 giờ.',
        '{"driver": "50mm PRO-G Graphene", "connection": "LIGHTSPEED 2.4GHz / Bluetooth / 3.5mm", "battery": "50 giờ", "microphone": "Cardioid 6mm tháo rời (Blue VO!CE)", "surround": "DTS Headphone:X 2.0", "weight": "345g"}'::jsonb,
        'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=900&q=80',
        'ACTIVE',
        FALSE,
        NOW() - INTERVAL '8 days'
    ),
    (
        '11111111-1111-1111-1111-000000000009',
        (SELECT id FROM categories WHERE slug = 'tai-nghe'),
        (SELECT id FROM brands WHERE slug = 'razer'),
        'Razer BlackShark V2 Pro (2023)',
        'razer-blackshark-v2-pro-2023',
        'Tai nghe Esports siêu nhẹ 320g, micro Super Wideband chuẩn phát thanh và pin 70 giờ.',
        'Razer BlackShark V2 Pro phiên bản 2023 nâng cấp micro HyperClear Super Wideband thu giọng rõ ràng tự nhiên, tích hợp sẵn profile EQ cho Valorant, CS2, Apex Legends và đệm tai FlowKnit thoáng khí.',
        '{"driver": "50mm TriForce Titanium", "connection": "HyperSpeed 2.4GHz / Bluetooth 5.2", "battery": "70 giờ (USB-C sạc nhanh)", "microphone": "HyperClear Super Wideband tháo rời", "surround": "THX Spatial Audio", "weight": "320g"}'::jsonb,
        'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=900&q=80',
        'ACTIVE',
        FALSE,
        NOW() - INTERVAL '9 days'
    ),
    (
        '11111111-1111-1111-1111-000000000010',
        (SELECT id FROM categories WHERE slug = 'man-hinh'),
        (SELECT id FROM brands WHERE slug = 'asus-rog'),
        'ASUS ROG Swift OLED PG27AQDM',
        'asus-rog-swift-oled-pg27aqdm',
        'Màn hình OLED 27 inch QHD 240Hz, thời gian phản hồi 0.03ms GTG và tản nhiệt tùy chỉnh chống burn-in.',
        'ASUS ROG Swift OLED PG27AQDM sở hữu tấm nền OLED độ tương phản vô cực 1.500.000:1, độ sáng đỉnh 1000 nits HDR, phủ chống chói Micro-texture và độ phủ màu 99% DCI-P3 với sai số Delta E < 2.',
        '{"panel": "27 inch OLED Anti-Glare", "resolution": "2560 x 1440 (QHD)", "refresh_rate": "240Hz", "response_time": "0.03ms (GTG)", "color_gamut": "99% DCI-P3, 135% sRGB", "sync": "G-SYNC Compatible / FreeSync Premium", "ports": "1x DP 1.4, 2x HDMI 2.0, USB Hub"}'::jsonb,
        'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80',
        'ACTIVE',
        TRUE,
        NOW() - INTERVAL '10 days'
    ),
    (
        '11111111-1111-1111-1111-000000000011',
        (SELECT id FROM categories WHERE slug = 'man-hinh'),
        (SELECT id FROM brands WHERE slug = 'asus-rog'),
        'ASUS ROG Strix XG27ACS 180Hz',
        'asus-rog-strix-xg27acs',
        'Màn hình Fast IPS 27 inch 2K 180Hz 1ms, tích hợp cổng USB-C DisplayPort và giá đỡ điện thoại.',
        'ASUS ROG Strix XG27ACS mang đến hiệu năng vượt tầm giá với tấm nền Fast IPS 180Hz sắc nét, công nghệ ELMB Sync loại bỏ bóng mờ chuyển động và chân đế công thái học gọn gàng có khe đặt smartphone.',
        '{"panel": "27 inch Fast IPS", "resolution": "2560 x 1440 (QHD)", "refresh_rate": "180Hz", "response_time": "1ms (GTG)", "color_gamut": "97% DCI-P3, 133% sRGB", "sync": "G-SYNC Compatible / ELMB Sync", "ports": "1x DP 1.4, 1x HDMI 2.0, 1x USB-C DP Alt"}'::jsonb,
        'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=900&q=80',
        'ACTIVE',
        FALSE,
        NOW() - INTERVAL '11 days'
    ),
    (
        '11111111-1111-1111-1111-000000000012',
        (SELECT id FROM categories WHERE slug = 'phu-kien'),
        (SELECT id FROM brands WHERE slug = 'steelseries'),
        'SteelSeries QcK Prism Cloth RGB',
        'steelseries-qck-prism-cloth',
        'Bàn di chuột vải Micro-Woven chuẩn Esports tích hợp viền LED RGB 2 vùng đồng bộ GameSense.',
        'SteelSeries QcK Prism Cloth kết hợp bề mặt vải dệt siêu mịn tối ưu cho cả cảm biến quang và laser cùng viền sáng RGB 2 vùng tùy biến theo sự kiện trong game như lượng máu, đạn hoặc thông báo Discord.',
        '{"surface": "Vải QcK Micro-Woven", "lighting": "2-Zone RGB PrismSync", "base": "Cao su chống trượt 4mm", "connection": "USB-A (dây dài 1.8m)", "compatibility": "SteelSeries GG / Engine"}'::jsonb,
        'https://images.unsplash.com/photo-1616588589676-62b3bd4ff6d2?auto=format&fit=crop&w=900&q=80',
        'ACTIVE',
        FALSE,
        NOW() - INTERVAL '12 days'
    )
ON CONFLICT (slug) DO NOTHING;

-- 5. Seed Product Variants (2-3 variants per product)
INSERT INTO product_variants (product_id, sku, variant_name, attributes, price, compare_at_price, stock_quantity, image_url, is_active)
VALUES
    -- Wooting 60HE+
    ('11111111-1111-1111-1111-000000000001', 'WT-60HE-L60-BLK', 'Đen / Lekker L60 (60g)', '{"color": "Đen", "switch": "Lekker L60"}'::jsonb, 4890000, 5290000, 18, 'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=900&q=80', TRUE),
    ('11111111-1111-1111-1111-000000000001', 'WT-60HE-L45-BLK', 'Đen / Lekker L45 (45g)', '{"color": "Đen", "switch": "Lekker L45"}'::jsonb, 5090000, 5490000, 12, 'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=900&q=80', TRUE),

    -- Keychron Q1 Pro
    ('11111111-1111-1111-1111-000000000002', 'KC-Q1P-BLK-RED', 'Carbon Black / K Pro Red', '{"color": "Carbon Black", "switch": "K Pro Red (Linear)"}'::jsonb, 4590000, 4990000, 15, 'https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?auto=format&fit=crop&w=900&q=80', TRUE),
    ('11111111-1111-1111-1111-000000000002', 'KC-Q1P-SLV-BRN', 'Silver Grey / K Pro Brown', '{"color": "Silver Grey", "switch": "K Pro Brown (Tactile)"}'::jsonb, 4590000, 4990000, 10, 'https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?auto=format&fit=crop&w=900&q=80', TRUE),
    ('11111111-1111-1111-1111-000000000002', 'KC-Q1P-WHT-BAN', 'Shell White / K Pro Banana', '{"color": "Shell White", "switch": "K Pro Banana (Early Tactile)"}'::jsonb, 4790000, 5190000, 7, 'https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?auto=format&fit=crop&w=900&q=80', TRUE),

    -- ASUS ROG Azoth
    ('11111111-1111-1111-1111-000000000003', 'ROG-AZOTH-BLK-SNW', 'Gunmetal Black / ROG NX Snow', '{"color": "Gunmetal Black", "switch": "ROG NX Snow (Linear)"}'::jsonb, 5990000, 6490000, 9, 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80', TRUE),
    ('11111111-1111-1111-1111-000000000003', 'ROG-AZOTH-WHT-SNW', 'Moonlight White / ROG NX Snow', '{"color": "Moonlight White", "switch": "ROG NX Snow (Linear)"}'::jsonb, 6190000, 6690000, 6, 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80', TRUE),

    -- Logitech G Pro X Superlight 2
    ('11111111-1111-1111-1111-000000000004', 'LOG-GPX2-BLK', 'Đen (Matte Black)', '{"color": "Đen"}'::jsonb, 3490000, 3890000, 28, 'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=900&q=80', TRUE),
    ('11111111-1111-1111-1111-000000000004', 'LOG-GPX2-WHT', 'Trắng (Matte White)', '{"color": "Trắng"}'::jsonb, 3490000, 3890000, 22, 'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=900&q=80', TRUE),
    ('11111111-1111-1111-1111-000000000004', 'LOG-GPX2-PNK', 'Hồng (Magenta)', '{"color": "Magenta"}'::jsonb, 3590000, 3990000, 11, 'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=900&q=80', TRUE),

    -- Razer Viper V3 Pro
    ('11111111-1111-1111-1111-000000000005', 'RZR-VV3P-BLK', 'Đen / Kèm 8K Dongle', '{"color": "Đen", "edition": "Standard 8K"}'::jsonb, 3890000, 4290000, 20, 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=900&q=80', TRUE),
    ('11111111-1111-1111-1111-000000000005', 'RZR-VV3P-WHT', 'Trắng / Kèm 8K Dongle', '{"color": "Trắng", "edition": "Standard 8K"}'::jsonb, 3990000, 4390000, 14, 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=900&q=80', TRUE),
    ('11111111-1111-1111-1111-000000000005', 'RZR-VV3P-FAKER', 'Faker Edition (Đỏ)', '{"color": "Đỏ", "edition": "Faker Limited"}'::jsonb, 4490000, 4790000, 5, 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=900&q=80', TRUE),

    -- ASUS ROG Harpe Ace
    ('11111111-1111-1111-1111-000000000006', 'ROG-HARPE-BLK', 'Đen (Aim Lab Edition)', '{"color": "Đen"}'::jsonb, 2790000, 3190000, 16, 'https://images.unsplash.com/photo-1563297007-0686b7003af7?auto=format&fit=crop&w=900&q=80', TRUE),
    ('11111111-1111-1111-1111-000000000006', 'ROG-HARPE-WHT', 'Trắng (Moonlight White)', '{"color": "Trắng"}'::jsonb, 2890000, 3290000, 12, 'https://images.unsplash.com/photo-1563297007-0686b7003af7?auto=format&fit=crop&w=900&q=80', TRUE),

    -- SteelSeries Arctis Nova Pro Wireless
    ('11111111-1111-1111-1111-000000000007', 'SS-NOVAPRO-PC-BLK', 'Bản PC & PlayStation / Đen', '{"color": "Đen", "platform": "PC / PlayStation"}'::jsonb, 8490000, 9290000, 10, 'https://images.unsplash.com/photo-1599669454699-248893623440?auto=format&fit=crop&w=900&q=80', TRUE),
    ('11111111-1111-1111-1111-000000000007', 'SS-NOVAPRO-PC-WHT', 'Bản PC & PlayStation / Trắng', '{"color": "Trắng", "platform": "PC / PlayStation"}'::jsonb, 8690000, 9490000, 6, 'https://images.unsplash.com/photo-1599669454699-248893623440?auto=format&fit=crop&w=900&q=80', TRUE),

    -- Logitech G Pro X 2 Lightspeed
    ('11111111-1111-1111-1111-000000000008', 'LOG-GPX2HS-BLK', 'Đen (Black)', '{"color": "Đen"}'::jsonb, 5290000, 5790000, 14, 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=900&q=80', TRUE),
    ('11111111-1111-1111-1111-000000000008', 'LOG-GPX2HS-WHT', 'Trắng (White)', '{"color": "Trắng"}'::jsonb, 5390000, 5890000, 9, 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=900&q=80', TRUE),

    -- Razer BlackShark V2 Pro (2023)
    ('11111111-1111-1111-1111-000000000009', 'RZR-BSV2P-BLK', 'Đen (2023 Edition)', '{"color": "Đen"}'::jsonb, 4390000, 4890000, 17, 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=900&q=80', TRUE),
    ('11111111-1111-1111-1111-000000000009', 'RZR-BSV2P-WHT', 'Trắng (2023 Edition)', '{"color": "Trắng"}'::jsonb, 4490000, 4990000, 11, 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=900&q=80', TRUE),

    -- ASUS ROG Swift OLED PG27AQDM
    ('11111111-1111-1111-1111-000000000010', 'ROG-PG27AQDM-STD', '27" QHD OLED 240Hz / Bảo hành 36T', '{"size": "27 inch", "warranty": "36 tháng chính hãng"}'::jsonb, 21990000, 24990000, 8, 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80', TRUE),
    ('11111111-1111-1111-1111-000000000010', 'ROG-PG27AQDM-ARM', '27" QHD OLED 240Hz + Kèm Arm HumanMotion', '{"size": "27 inch", "bundle": "Kèm Arm màn hình"}'::jsonb, 22990000, 26290000, 5, 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80', TRUE),

    -- ASUS ROG Strix XG27ACS
    ('11111111-1111-1111-1111-000000000011', 'ROG-XG27ACS-BLK', 'Đen / 27" 2K 180Hz Fast IPS', '{"color": "Đen", "size": "27 inch"}'::jsonb, 7290000, 7990000, 19, 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=900&q=80', TRUE),
    ('11111111-1111-1111-1111-000000000011', 'ROG-XG27ACS-WHT', 'Trắng / 27" 2K 180Hz Fast IPS', '{"color": "Trắng", "size": "27 inch"}'::jsonb, 7590000, 8290000, 13, 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=900&q=80', TRUE),

    -- SteelSeries QcK Prism Cloth RGB
    ('11111111-1111-1111-1111-000000000012', 'SS-QCK-PRISM-M', 'Size M (320 x 270 x 4mm)', '{"size": "Medium (320x270mm)"}'::jsonb, 990000, 1190000, 35, 'https://images.unsplash.com/photo-1616588589676-62b3bd4ff6d2?auto=format&fit=crop&w=900&q=80', TRUE),
    ('11111111-1111-1111-1111-000000000012', 'SS-QCK-PRISM-XL', 'Size XL (900 x 300 x 4mm)', '{"size": "XL Deskmat (900x300mm)"}'::jsonb, 1490000, 1790000, 24, 'https://images.unsplash.com/photo-1616588589676-62b3bd4ff6d2?auto=format&fit=crop&w=900&q=80', TRUE),
    ('11111111-1111-1111-1111-000000000012', 'SS-QCK-PRISM-3XL', 'Size 3XL (1220 x 590 x 4mm)', '{"size": "3XL Full Desk (1220x590mm)"}'::jsonb, 2290000, 2690000, 9, 'https://images.unsplash.com/photo-1616588589676-62b3bd4ff6d2?auto=format&fit=crop&w=900&q=80', TRUE)
ON CONFLICT (sku) DO NOTHING;

-- 6. Seed Product Gallery Images
INSERT INTO product_images (product_id, image_url, alt_text, display_order)
SELECT v.product_id::uuid, v.image_url, v.alt_text, v.display_order
FROM (VALUES
    ('11111111-1111-1111-1111-000000000001', 'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=1000&q=80', 'Wooting 60HE+ góc nhìn tổng thể', 1),
    ('11111111-1111-1111-1111-000000000001', 'https://images.unsplash.com/photo-1541140532154-b024d705b90a?auto=format&fit=crop&w=1000&q=80', 'Wooting 60HE+ đèn nền RGB', 2),

    ('11111111-1111-1111-1111-000000000002', 'https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?auto=format&fit=crop&w=1000&q=80', 'Keychron Q1 Pro khung nhôm CNC', 1),
    ('11111111-1111-1111-1111-000000000002', 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1000&q=80', 'Keychron Q1 Pro góc nghiêng keycap', 2),

    ('11111111-1111-1111-1111-000000000003', 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1000&q=80', 'ASUS ROG Azoth màn hình OLED', 1),
    ('11111111-1111-1111-1111-000000000003', 'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=1000&q=80', 'ASUS ROG Azoth góc làm việc', 2),

    ('11111111-1111-1111-1111-000000000004', 'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=1000&q=80', 'Logitech G Pro X Superlight 2', 1),
    ('11111111-1111-1111-1111-000000000004', 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=1000&q=80', 'Logitech G Pro X Superlight 2 trên bàn di', 2),

    ('11111111-1111-1111-1111-000000000005', 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=1000&q=80', 'Razer Viper V3 Pro siêu nhẹ 54g', 1),
    ('11111111-1111-1111-1111-000000000005', 'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=1000&q=80', 'Razer Viper V3 Pro góc cầm chuột', 2),

    ('11111111-1111-1111-1111-000000000006', 'https://images.unsplash.com/photo-1563297007-0686b7003af7?auto=format&fit=crop&w=1000&q=80', 'ASUS ROG Harpe Ace Aim Lab', 1),
    ('11111111-1111-1111-1111-000000000006', 'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=1000&q=80', 'ASUS ROG Harpe Ace cận cảnh', 2),

    ('11111111-1111-1111-1111-000000000007', 'https://images.unsplash.com/photo-1599669454699-248893623440?auto=format&fit=crop&w=1000&q=80', 'SteelSeries Arctis Nova Pro Wireless', 1),
    ('11111111-1111-1111-1111-000000000007', 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=1000&q=80', 'SteelSeries Arctis Nova Pro Wireless chi tiết earcup', 2),

    ('11111111-1111-1111-1111-000000000008', 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=1000&q=80', 'Logitech G Pro X 2 Lightspeed', 1),
    ('11111111-1111-1111-1111-000000000008', 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80', 'Logitech G Pro X 2 Lightspeed góc nghiêng', 2),

    ('11111111-1111-1111-1111-000000000009', 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80', 'Razer BlackShark V2 Pro 2023', 1),
    ('11111111-1111-1111-1111-000000000009', 'https://images.unsplash.com/photo-1599669454699-248893623440?auto=format&fit=crop&w=1000&q=80', 'Razer BlackShark V2 Pro micro tháo rời', 2),

    ('11111111-1111-1111-1111-000000000010', 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1000&q=80', 'ASUS ROG Swift OLED PG27AQDM', 1),
    ('11111111-1111-1111-1111-000000000010', 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=1000&q=80', 'ASUS ROG Swift OLED góc setup Gaming', 2),

    ('11111111-1111-1111-1111-000000000011', 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=1000&q=80', 'ASUS ROG Strix XG27ACS 180Hz', 1),
    ('11111111-1111-1111-1111-000000000011', 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1000&q=80', 'ASUS ROG Strix XG27ACS hiển thị 2K', 2),

    ('11111111-1111-1111-1111-000000000012', 'https://images.unsplash.com/photo-1616588589676-62b3bd4ff6d2?auto=format&fit=crop&w=1000&q=80', 'SteelSeries QcK Prism Cloth RGB', 1),
    ('11111111-1111-1111-1111-000000000012', 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1000&q=80', 'SteelSeries QcK Prism góc máy Esports', 2)
) AS v(product_id, image_url, alt_text, display_order)
WHERE NOT EXISTS (
    SELECT 1 FROM product_images pi
    WHERE pi.product_id = v.product_id::uuid AND pi.display_order = v.display_order
);
