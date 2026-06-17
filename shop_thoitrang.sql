CREATE DATABASE IF NOT EXISTS shop_thoitrang
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE shop_thoitrang;


CREATE TABLE roles (
    role_id   TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    role_name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE users (
    user_id       INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    email         VARCHAR(255)  NOT NULL UNIQUE,
    phone         VARCHAR(20)   UNIQUE,
    password_hash VARCHAR(255)  NULL,
    full_name     VARCHAR(150)  NOT NULL,
    avatar_url    VARCHAR(500),
    gender        ENUM('male','female','other'),
    date_of_birth DATE,
    role_id       TINYINT UNSIGNED NOT NULL DEFAULT 1,
    is_active     BOOLEAN NOT NULL DEFAULT TRUE,
    is_verified   BOOLEAN NOT NULL DEFAULT FALSE,
    google_id     VARCHAR(255)  NULL UNIQUE,
    auth_provider ENUM('local','google','facebook') NOT NULL DEFAULT 'local',
    facebook_id   VARCHAR(255)  NULL UNIQUE,
    created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(role_id)
);

CREATE TABLE otp_verifications (
    otp_id     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id    INT UNSIGNED NOT NULL,
    otp_code   VARCHAR(10) NOT NULL,
    purpose    ENUM('register','forgot_password','phone_verify','2fa') NOT NULL,
    expired_at DATETIME NOT NULL,
    is_used    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);


CREATE TABLE seller_profiles (
    seller_id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id          INT UNSIGNED NOT NULL UNIQUE,
    shop_name        VARCHAR(200) NOT NULL,
    shop_logo_url    VARCHAR(500),
    shop_description TEXT,
    verify_status    ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);


CREATE TABLE categories (
    category_id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL -- Trang phục hay vật liệu
);

CREATE TABLE subcategories (
    subcategory_id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    category_id      INT UNSIGNED NOT NULL,
    subcategory_name VARCHAR(100) NOT NULL, -- -- Trang phục: Cosplay, Lễ hội, Truyền thống, Khác. Vật liệu: Vải, Tóc giả, Nhựa in, Mạch điện 
    FOREIGN KEY (category_id) REFERENCES categories(category_id)
);

CREATE TABLE products (
    product_id     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    subcategory_id INT UNSIGNED,
    seller_id      INT UNSIGNED NOT NULL,  
    product_name   VARCHAR(150) NOT NULL,
    description    TEXT,
    image_url  		VARCHAR(500) NOT NULL,
    base_price     DECIMAL(10,2) NOT NULL,
    rent_price 		DECIMAL(10,2),
    is_rentable    BOOLEAN NOT NULL DEFAULT FALSE,
    is_active      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (subcategory_id) REFERENCES subcategories(subcategory_id),
    FOREIGN KEY (seller_id)      REFERENCES seller_profiles(seller_id)
);

CREATE TABLE product_variants (
    variant_id     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,  
    product_id     INT UNSIGNED NOT NULL,                  
    size           VARCHAR(50),
    color          VARCHAR(50),
    material       VARCHAR(100),
    price          DECIMAL(10,2),
    stock_quantity INT NOT NULL DEFAULT 0,
    FOREIGN KEY (product_id) REFERENCES products(product_id)
);

CREATE TABLE orders (
    order_id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    buyer_id        INT UNSIGNED NOT NULL,
    order_type      ENUM('buy','rent') NOT NULL,
    total_price    DECIMAL(14,0) NOT NULL DEFAULT 0,
    address_receive TEXT,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (buyer_id)   REFERENCES users(user_id)
);

CREATE TABLE order_items (
    order_item_id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id        INT UNSIGNED NOT NULL,
    seller_id       INT UNSIGNED NOT NULL,
    product_id      INT UNSIGNED NOT NULL,  
    variant_id      INT UNSIGNED,           
    item_type       ENUM('buy','rent') NOT NULL,
    quantity        TINYINT UNSIGNED NOT NULL DEFAULT 1,
    total_price     DECIMAL(12,0) NOT NULL,
    rent_start_date DATE,
    rent_end_date   DATE,
    FOREIGN KEY (order_id)   REFERENCES orders(order_id),
    FOREIGN KEY (seller_id)  REFERENCES seller_profiles(seller_id),
    FOREIGN KEY (product_id) REFERENCES products(product_id),
    FOREIGN KEY (variant_id) REFERENCES product_variants(variant_id)
);


CREATE TABLE wishlists (
    wishlist_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id     INT UNSIGNED NOT NULL,
    product_id  INT UNSIGNED NOT NULL,
    added_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, product_id),
    FOREIGN KEY (user_id)    REFERENCES users(user_id),
    FOREIGN KEY (product_id) REFERENCES products(product_id)
);


INSERT INTO roles (role_name) VALUES
    ('customer'), ('seller');

-- Thêm tài khoản
INSERT INTO users(user_id,email,phone,password_hash,full_name,role_id,is_active,is_verified,auth_provider)
VALUES
(1,'seller@gmail.com','0936457891','$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy','Seller Shop',2,1,1,'local');


-- Thêm Seller Profile
INSERT INTO seller_profiles(seller_id,user_id,shop_name,shop_logo_url,shop_description,verify_status)
VALUES
(1,1,'CST Shop',NULL,'Cửa hàng thời trang và vật liệu thiết kế','approved');

-- Categories
INSERT INTO categories(category_name)
VALUES('Trang phục'),('Vật liệu');

-- Subcategories

INSERT INTO subcategories(category_id,subcategory_name)
VALUES
(1,'Cosplay'),
(1,'Lễ hội'),
(1,'Truyền thống'),
(1,'Dạ hội'),
(1,'Khác');

-- Products

INSERT INTO products(subcategory_id,seller_id,product_name,description,image_url,base_price,is_rentable)
VALUES
(1,1,'Trang phục Cosplay Naruto','Bộ cosplay Naruto đầy đủ phụ kiện','https://res.cloudinary.com/dj25wr6y9/image/upload/v1781660934/naruto_nslkqm.jpg',850000,1),
(1,1,'Trang phục Cosplay Gojo Satoru','Bộ cosplay Gojo Jujutsu Kaisen','https://res.cloudinary.com/dj25wr6y9/image/upload/v1781660825/Gojo_m7dukm.jpg',990000,1),
(2,1,'Trang phục Halloween','Trang phục phù thủy Halloween','https://res.cloudinary.com/dj25wr6y9/image/upload/v1781661171/wizard_yh4u6p.jpg',650000,1),
(3,1,'Áo dài truyền thống Việt Nam','Áo dài nữ cao cấp','https://res.cloudinary.com/dj25wr6y9/image/upload/v1781661225/aodai_vywslz.jpg',1200000,0),
(3,1,'Kimono Nhật Bản','Kimono truyền thống Nhật Bản','https://res.cloudinary.com/dj25wr6y9/image/upload/v1781661324/kimono_nm8xdw.jpg',1800000,1),
(4,1,'Váy Dạ Hội Luxury','Váy dạ hội cao cấp','https://res.cloudinary.com/dj25wr6y9/image/upload/v1781661376/aodahoi_eo4rqo.webp',2500000,1),
(5,1,'Vest Nam Cao Cấp','Vest nam dự tiệc sang trọng','https://res.cloudinary.com/dj25wr6y9/image/upload/v1781662005/vest_nebqos.webp',2200000,0),
(1,1,'Trang phục Cosplay Mikasa','Cosplay Attack On Titan','https://res.cloudinary.com/dj25wr6y9/image/upload/v1781662144/mikasa_dm5blp.jpg',950000,1);

-- Product Variants

INSERT INTO product_variants(product_id,size,color,material,price,stock_quantity)
VALUES
(1,'S','','',850000,15),
(1,'M','','',850000,20),
(1,'L','','',850000,12),

(2,'M','','',990000,10),
(2,'L','','',990000,15),

(3,'M','','',650000,25),
(3,'L','','',650000,18),

(4,'S','','',1200000,8),
(4,'M','','',1200000,10),

(5,'M','','',1800000,5),
(5,'L','','',1800000,8),

(6,'S','','',2500000,5),
(6,'M','','',2500000,7),

(7,'M','','',2200000,10),
(7,'L','','',2200000,12),

(8,'S','','',950000,14),
(8,'M','','',950000,20);

INSERT INTO subcategories(category_id,subcategory_name)
VALUES
(2,'Vải'),
(2,'Tóc giả'),
(2,'Nhựa in 3D'),
(2,'Mạch điện tử'),
(2,'Phụ kiện');

INSERT INTO products(subcategory_id,seller_id,product_name,description,image_url,base_price,is_rentable)
VALUES
(6,1,'Vải Cotton Trắng','Vải cotton mềm mại dùng may trang phục cosplay','https://res.cloudinary.com/dj25wr6y9/image/upload/v1781662219/cotton_white_xzjgc5.webp',120000,0),
(6,1,'Vải Gấm Hoa Văn','Vải gấm cao cấp dùng may trang phục truyền thống','https://res.cloudinary.com/dj25wr6y9/image/upload/v1781662273/vai-gam-7-min_bbfl9d.jpg',280000,0),

(7,1,'Tóc Giả Dài Màu Vàng','Tóc giả cosplay nhân vật anime','https://res.cloudinary.com/dj25wr6y9/image/upload/v1781662335/wig_blonde_ufbnp2.webp',350000,0),
(7,1,'Tóc Giả Ngắn Màu Trắng','Tóc giả cosplay phong cách fantasy','https://res.cloudinary.com/dj25wr6y9/image/upload/v1781662379/wig_white_ljnrfc.webp',320000,0),

(8,1,'Nhựa ABS In 3D','Nhựa ABS làm phụ kiện cosplay','/https://res.cloudinary.com/dj25wr6y9/image/upload/v1781662660/abs_d8reyk.jpg',450000,0),
(8,1,'Nhựa PLA In 3D','Nhựa PLA thân thiện môi trường','https://res.cloudinary.com/dj25wr6y9/image/upload/v1781662715/pla_amnzmv.jpg',390000,0),

(9,1,'LED RGB Mini','Đèn LED dùng cho trang phục phát sáng','https://res.cloudinary.com/dj25wr6y9/image/upload/v1781662804/leb_folp9t.webp',50000,0),
(9,1,'Pin Sạc Lithium 18650','Pin cấp nguồn cho phụ kiện cosplay','https://res.cloudinary.com/dj25wr6y9/image/upload/v1781662864/pin_l0jw8a.jpg',80000,0),

(10,1,'Kiếm Cosplay Chưa Sơn','Phụ kiện cosplay bằng nhựa cứng','https://res.cloudinary.com/dj25wr6y9/image/upload/v1781662967/ki%E1%BA%BFm_mo78x7.jpg',250000,0),
(10,1,'Mặt Nạ Cosplay Trắng','Mặt nạ dùng cho hóa trang và cosplay','https://res.cloudinary.com/dj25wr6y9/image/upload/v1781663017/whitemassk_viypl9.jpg',150000,0);

INSERT INTO product_variants(product_id,size,color,material,price,stock_quantity)
VALUES

(9,'1m','Trắng','Cotton',120000,100),
(9,'2m','Trắng','Cotton',220000,80),

(10,'1m','Đỏ','Gấm',280000,50),
(10,'2m','Đỏ','Gấm',540000,30),

(11,'Free Size','Vàng','Sợi tổng hợp',350000,40),
(12,'Free Size','Trắng','Sợi tổng hợp',320000,35),

(13,'1kg','Đen','ABS',450000,25),
(14,'1kg','Trắng','PLA',390000,30),

(15,'Mini','RGB','LED',50000,200),
(16,'18650','Xanh','Lithium',80000,150),

(17,'90cm','Đen','ABS',250000,20),
(18,'Free Size','Trắng','Nhựa cứng',150000,60);

-- Users
CREATE INDEX idx_users_email       ON users(email);
CREATE INDEX idx_users_phone       ON users(phone);
CREATE INDEX idx_users_role        ON users(role_id);
CREATE INDEX idx_users_google_id   ON users(google_id);
CREATE INDEX idx_users_facebook_id ON users(facebook_id);

-- Products
CREATE INDEX idx_products_seller      ON products(seller_id);
CREATE INDEX idx_products_subcategory ON products(subcategory_id);

-- Orders
CREATE INDEX idx_orders_buyer   ON orders(buyer_id);
CREATE INDEX idx_orders_created ON orders(created_at);

-- Order items
CREATE INDEX idx_order_items_order   ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);

