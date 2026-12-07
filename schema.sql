CREATE TABLE IF NOT EXISTS categories(id INTEGER PRIMARY KEY,name TEXT NOT NULL,image TEXT,sort INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,name TEXT NOT NULL,description TEXT,image TEXT,price REAL NOT NULL CHECK(price>0),sale_price REAL,unit TEXT DEFAULT 'كيلو',available INTEGER DEFAULT 1,is_offer INTEGER DEFAULT 0,sort INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,code TEXT UNIQUE,name TEXT,phone TEXT,area TEXT,address TEXT,notes TEXT,items TEXT,delivery REAL,total REAL,status TEXT DEFAULT 'جديد',created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT);
INSERT INTO categories(name,sort) SELECT column1,column2 FROM (VALUES('اللحوم الطازجة',1),('اللحوم المجمدة',2),('الدواجن',3),('الكبدة والممبار',4),('اللحوم المفرومة',5),('البرجر والكفتة',6),('السجق والنقانق',7),('المجمدات',8),('منتجات متنوعة',9)) WHERE NOT EXISTS(SELECT 1 FROM categories);
INSERT OR IGNORE INTO settings VALUES('hero_title','الجودة اللي تستحقها.. والطعم اللي تحبه'),('hero_text','لحوم مختارة بعناية، وجودة تضمن لك أفضل مذاق في كل وجبة.'),('hero_button','تسوق الآن'),('hero_image',''),('about_text','نختار اللحوم بعناية، ونهتم بالنظافة وتنوع المنتجات ورضا كل عميل.'),('about_image',''),('phone',''),('whatsapp',''),('address',''),('hours',''),('facebook',''),('delivery_fee','0');

CREATE TABLE IF NOT EXISTS login_attempts(ip_hash TEXT PRIMARY KEY,attempts INTEGER NOT NULL DEFAULT 0,window_start INTEGER NOT NULL,blocked_until INTEGER NOT NULL DEFAULT 0);

CREATE TABLE IF NOT EXISTS hero_image_chunks (chunk_index INTEGER PRIMARY KEY, data TEXT NOT NULL);
