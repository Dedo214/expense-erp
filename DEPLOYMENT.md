# دليل النشر للإنتاج — Production Deployment Guide

> **هدف هذا الدليل**: تحويل مشروع ERP المحلي إلى موقع حقيقي على الإنترنت
> يمكن الوصول إليه من أي مكان في العالم.

---

## 📋 جدول المحتويات

1. [نظرة عامة على خيارات النشر](#-نظرة-عامة-على-خيارات-النشر)
2. [الخيار 1: Render (Backend) + Vercel (Frontend) — الأسهل للمبتدئين](#-الخيار-1-render-backend--vercel-frontend)
3. [الخيار 2: Railway — كل شيء في مكان واحد](#-الخيار-2-railway)
4. [الخيار 3: VPS مع Nginx + Docker (تحكم كامل)](#-الخيار-3-vps-مع-nginx--docker)
5. [ربط النطاق المخصص (Custom Domain)](#-ربط-النطاق-المخصص)
6. [إعداد SSL (HTTPS)](#-إعداد-ssl)
7. [قاعدة بيانات PostgreSQL للإنتاج](#-قاعدة-البيانات)
8. [البنود الأساسية للإنتاج](#-البنود-الأساسية)
9. [استكشاف الأخطاء وإصلاحها](#-استكشاف-الأخطاء)
10. [التحقق من أن الموقع يعمل](#-التحقق)

---

## 🎯 نظرة عامة على خيارات النشر

| الخيار | التكلفة | الصعوبة | المميزات |
|--------|---------|---------|----------|
| **Render + Vercel** | مجاني ~$0 | ⭐ سهل | أسرع نشر، إدارة آلية، SSL مجاني |
| **Railway** | مجاني ~$0 | ⭐ سهل | كل شيء في منصة واحدة |
| **VPS + Docker** | ~$5-10/شهر | ⭐⭐⭐ متوسط | تحكم كامل، قابلية توسع عالية |

### ماذا ستحتاج
- ✅ **حساب GitHub** (مجاني) لاستضافة الكود
- ✅ **حساب Render** (مجاني) — [signup.render.com](https://signup.render.com)
- ✅ **حساب Vercel** (مجاني) — [vercel.com/signup](https://vercel.com/signup)
- ✅ **نطاق (Domain)** —可选择 (اختياري) e.g., myerp.com من Namecheap أو GoDaddy

---

## 🚀 الخيار 1: Render (Backend) + Vercel (Frontend)

### الخطوة 1: رفع الكود إلى GitHub

```bash
# 1. أنشئ مستودعاً جديداً على GitHub (public أو private)
# 2. شغّل الأوامر التالية في مجلد المشروع:

git init
git add .
git commit -m "Initial commit for production deployment"
git branch -M main
git remote add origin https://github.com/your-username/expense-erp.git
git push -u origin main
```

### الخطوة 2: نشر قاعدة البيانات (PostgreSQL على Render)

1. ادخل إلى [Render Dashboard](https://dashboard.render.com)
2. اضغط **New +** → **PostgreSQL**
3. اختر:
   - **Name**: `expense-erp-db`
   - **Database**: `expense_erp`
   - **User**: `erp_user`
   - **Plan**: Free
4. اضغط **Create Database**
5. **📝 انسخ** الـ **Internal Database URL** و **External Database URL** — ستحتاجها لاحقاً

### الخطوة 3: نشر الخادم الخلفي (Backend API)

1. في [Render Dashboard](https://dashboard.render.com)، اضغط **New +** → **Web Service**
2. اختر مستودع GitHub الخاص بك
3. الإعدادات:
   - **Name**: `expense-erp-api`
   - **Runtime**: `Node`
   - **Build Command**: `cd backend && npm install`
   - **Start Command**: `cd backend && node src/server.js`
   - **Plan**: Free
4. أضف **Environment Variables** (اضغط Advanced):
   ```
   NODE_ENV = production
   PORT = 5000
   DB_TYPE = postgresql
   DB_HOST = (من Internal Database URL)
   DB_PORT = 5432
   DB_NAME = expense_erp
   DB_USER = erp_user
   DB_PASSWORD = (من Internal Database URL)
   DB_SSL = true
   JWT_SECRET = (أنشئ قيمة عشوائية: openssl rand -hex 32)
   JWT_REFRESH_SECRET = (أنشئ قيمة عشوائية أخرى)
   ENCRYPTION_KEY = (أنشئ قيمة عشوائية: openssl rand -hex 16)
   CORS_ORIGIN = https://expense-erp-frontend.vercel.app
   LOG_LEVEL = warn
   ```
5. اضغط **Create Web Service**
6. ⏳ انتظر حتى انتهاء البناء (5-10 دقائق)
7. بعد الانتهاء، ستحصل على رابط مثل: `https://expense-erp-api.onrender.com`
8. **📝 انسخ هذا الرابط**

### الخطوة 4: إعداد قاعدة البيانات PostgreSQL

> **مهم**: يجب تشغيل schema.pg.sql لإنشاء الجداول في قاعدة البيانات

**الطريقة السهلة**: من [Render Dashboard](https://dashboard.render.com):
1. اذهب إلى PostgreSQL service → **Connect**
2. انسخ أمر الاتصال (psql)
3. شغّله في terminal المحلي:
   ```bash
   # استبدل URI بـ External Database URL من Render
   psql "postgresql://erp_user:PASSWORD@HOST:5432/expense_erp"
   ```
4. بعد الاتصال، شغّل:
   ```sql
   \i backend/src/config/schema.pg.sql
   ```
5. تأكد من نجاح الأمر بكتابة `\dt` لعرض الجداول

**بديل**: يمكن الاتصال عبر [pgAdmin](https://www.pgadmin.org/) أو أي Client PostgreSQL آخر.

### الخطوة 5: إنشاء المستخدم الأول (Admin)

بعد تشغيل schema.pg.sql، أدخل المستخدم المشرف:

```sql
-- أدخل هذه الأوامر في psql أو pgAdmin

INSERT INTO roles (name, label, description, is_system) VALUES
  ('super_admin', 'مدير النظام', 'صلاحية كاملة', TRUE);

-- كلمة المرور: admin123 (مشفرة)
INSERT INTO users (username, email, password_hash, full_name, role, is_active)
VALUES (
  'admin',
  'admin@company.com',
  '$2a$12$LJ3m4ys3Lk0TSwHlvD.CuOo0m0PQ0pcVrYBkKL0CJk0q0L0E0K0S',
  'مدير النظام',
  'super_admin',
  TRUE
);
```

> ⚠️ **ملاحظة**: كلمة المرور أعلاه هي مثال. استخدم الأمر التالي لتوليد hash حقيقي:
> ```bash
> node -e "const bcrypt = require('bcryptjs'); bcrypt.hash('admin123', 12).then(console.log)"
> ```

### الخطوة 6: نشر الواجهة الأمامية (Frontend على Vercel)

1. ادخل إلى [Vercel Dashboard](https://vercel.com/dashboard)
2. اضغط **Add New...** → **Project**
3. استورد مستودع GitHub
4. الإعدادات:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build` (default)
   - **Output Directory**: `dist` (default)
5. أضف **Environment Variable**:
   ```
   VITE_API_URL = https://expense-erp-api.onrender.com
   ```
6. اضغط **Deploy**
7. ⏳ انتظر 2-3 دقائق
8. 🎉 **مبروك!** موقعك أصبح متاحاً على: `https://expense-erp-frontend.vercel.app`

> **ملاحظة مهمة**: إذا واجهت مشكلة في الخطوة 4 (طباعة المسار أثناء البناء)،
> توجه إلى إعدادات المشروع على Vercel: Settings → Git → Ignored Build Step,
> واجعلها `ls ./frontend/package.json` أو استخدم التهيئة التلقائية.

### الخطوة 7: ربط الواجهة بالخلفية

عدّل `CORS_ORIGIN` في **Render (Backend)**:
1. Render Dashboard → expense-erp-api → Environment
2. عدّل `CORS_ORIGIN` إلى:
   ```
   CORS_ORIGIN = https://expense-erp-frontend.vercel.app
   ```
3. أضف **Automatic Deploy** من GitHub (اختياري)

---

## 🚂 الخيار 2: Railway

### النشر السريع

1. ارفع الكود إلى GitHub
2. ادخل إلى [Railway Dashboard](https://railway.app/dashboard)
3. اضغط **New Project** → **Deploy from GitHub repo**
4. اختر مستودعك
5. Railway سيكتشف `railway.toml` تلقائياً

### إضافة قاعدة البيانات

1. اضغط **New** → **Database** → **Add PostgreSQL**
2. Railway سيربط قاعدة البيانات تلقائياً بالخدمة
3. أضف المتغيرات البيئية في Railway Dashboard:
   ```
   CORS_ORIGIN = https://your-app.railway.app
   NODE_ENV = production
   ```
4. شغّل schema.pg.sql عبر Railway PostgreSQL plugin

### نشر الواجهة الأمامية

نظراً لأن Railway متخصص في الـ Backend، أنشئ **مشروعاً ثانياً** على Railway للواجهة:
- استخدم Dockerfile لخدمة ملفات `frontend/dist`
- أو استخدم Vercel/Netlify للواجهة (أسهل)

---

## 🖥️ الخيار 3: VPS مع Nginx + Docker

### المتطلبات
- سيرفر VPS (Ubuntu 22.04+) — يوصى بـ [DigitalOcean](https://digitalocean.com) ($6/شهر)
- Docker و Docker Compose
- نطاق (Domain) موجه إلى IP السيرفر

### الخطوة 1: إعداد السيرفر

```bash
# اتصل بالسيرفر
ssh root@your-server-ip

# حدّث النظام
apt update && apt upgrade -y

# ثبت Docker
curl -fsSL https://get.docker.com | sh
apt install -y docker-compose-plugin

# انسخ المشروع
git clone https://github.com/your-username/expense-erp.git
cd expense-erp
```

### الخطوة 2: إعداد المتغيرات البيئية

```bash
# أنشئ ملف .env (لن يتم رفعه إلى git)
cat > .env << 'EOF'
JWT_SECRET=$(openssl rand -hex 32)
JWT_REFRESH_SECRET=$(openssl rand -hex 32)
ENCRYPTION_KEY=$(openssl rand -hex 16)
DB_PASSWORD=$(openssl rand -base64 12 | tr -dc a-zA-Z0-9)
CORS_ORIGIN=https://myerp.com
EOF
```

### الخطوة 3: تشغيل التطبيق

```bash
# شغّل الكل مع Docker Compose
docker compose up -d

# تحقق من الحالة
docker compose ps
docker compose logs -f

# طبّق schema PostgreSQL
docker compose exec -T postgres psql -U erp_user -d expense_erp < backend/src/config/schema.pg.sql
```

### الخطوة 4: إعداد Nginx (اختياري — إذا لم تستخدم Docker Compose)

إذا كنت تستخدم **nginx.conf** الموجود في المشروع مباشرة:

```bash
# انسخ ملف الإعدادات
cp nginx.conf /etc/nginx/sites-available/erp

# عدّل server_name إلى نطاقك
sed -i 's/erp.example.com/myerp.com/g' /etc/nginx/sites-available/erp

# فعّل الموقع
ln -s /etc/nginx/sites-available/erp /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
```

> ⚠️ مهم: الـ nginx.conf يفترض أن الـ Frontend مبني مسبقاً في `frontend/dist`
> والـ Backend يعمل على port 5000.

### الخطوة 5: تشغيل Backend مع PM2 (بديل Docker)

```bash
npm install -g pm2

# بناء الواجهة
cd frontend && npm install && npm run build

# تشغيل الخلفية
cd ../backend && npm install --omit=dev
NODE_ENV=production pm2 start src/server.js --name expense-erp-api
pm2 save
pm2 startup
```

---

## 🌐 ربط النطاق المخصص

### على Vercel (أسهل طريقة)

1. Vercel Dashboard → Project → **Settings** → **Domains**
2. أضف نطاقك: `myerp.com`
3. اتبع التعليمات لتغيير **Nameservers** عند مسجل النطاق:
   ```
   ns1.vercel-dns.com
   ns2.vercel-dns.com
   ```
4. انتظر حتى انتشار DNS (5-30 دقيقة)
5. 🎉 موقعك أصبح على: `https://myerp.com`

### على Render

1. Render Dashboard → Web Service → **Settings** → **Custom Domain**
2. أضف `api.myerp.com` للـ Backend
3. أضف `myerp.com` للـ Frontend
4. أضف **CNAME record** في إعدادات DNS عند مسجل النطاق

### على VPS

1. أضف **A record** في إعدادات DNS عند مسجل النطاق:
   ```
   @ → your-server-ip
   ```
2. انتظر انتشار DNS
3. استخدم Certbot لإضافة SSL:
   ```bash
   apt install -y certbot python3-certbot-nginx
   certbot --nginx -d myerp.com
   ```

---

## 🔒 إعداد SSL (HTTPS)

### Vercel / Render (تلقائي)
- ✅ **تلقائي بالكامل** — لا حاجة لأي إعداد
- SSL/TLS مشمول في جميع الخطط المجانية

### VPS يدوي
```bash
# ثبت Certbot
apt install -y certbot python3-certbot-nginx

# احصل على شهادة
certbot --nginx -d myerp.com -d www.myerp.com

# جدّد تلقائياً
echo "0 0 * * * /usr/bin/certbot renew --quiet" | crontab -
```

---

## 🗄️ قاعدة البيانات

### PostgreSQL للتوليد (موصى به للإنتاج)
```env
DB_TYPE=postgresql
DB_HOST=your-host
DB_PORT=5432
DB_NAME=expense_erp
DB_USER=erp_user
DB_PASSWORD=your_strong_password
DB_SSL=true
```

### SQLite للتجربة فقط (ليس للإنتاج)
```env
DB_TYPE=sqlite
# SQLite ستُستخدم تلقائياً — لا حاجة لإعدادات إضافية
```
> ⚠️ **تحذير**: لا تستخدم SQLite في الإنتاج.
> SQLite لا تدعم الاتصالات المتزامنة وقد تفقد البيانات مع عدة مستخدمين.

### ترحيل SQLite → PostgreSQL (إذا كان لديك بيانات موجودة)

```bash
# 1. صدّر بيانات SQLite
cd backend
node -e "
const db = require('./src/config/database');
const data = db.all('SELECT * FROM expenses');
require('fs').writeFileSync('export.json', JSON.stringify(data));
"

# 2. استورد إلى PostgreSQL (بعد إنشاء الجداول عبر schema.pg.sql)
psql "postgresql://..." -c "\COPY expenses FROM 'export.json'"
```

---

## ✅ البنود الأساسية للإنتاج

### 1. الأمان
- ✅ غير كل كلمات السر الافتراضية
- ✅ استخدم JWT_SECRET قوي (32 حرفاً عشوائياً)
- ✅ فعّل HTTPS
- ✅ حدث CORS_ORIGIN بنطاقك الفعلي
- ✅ استخدم Rate Limiting (مفعل مسبقاً)

### 2. قاعدة البيانات
- ✅ استخدم PostgreSQL (وليس SQLite)
- ✅ فعّل SSL للاتصال بقاعدة البيانات
- ✅ أنشئ نسخ احتياطي يومي

### 3. الأداء
- ✅ Compression (Gzip) — مفعل مسبقاً
- ✅ Cache headers للأصول الثابتة
- ✅ بناء الإنتاج (Production Build)
- ✅ Lazy loading للمكونات

### 4. المراقبة
- ✅ Health check endpoint: `/api/health`
- ✅ Logging عبر Winston
- ✅ Graceful shutdown
- ✅ Unhandled rejection handling

### 5. PWA (متاح دوماً)
- ✅ يعمل بدون إنترنت (offline mode)
- ✅ يمكن تثبيته كهاتف محمول (Add to Home Screen)
- ✅ إشعارات (عند توفر الإنترنت)

---

## 🔧 استكشاف الأخطاء

### ❌ "502 Bad Gateway" على Vercel
**الحل**: تأكد من صحة `VITE_API_URL` في متغيرات Vercel. يجب أن يكون رابط Backend كاملاً (مع https://).

### ❌ "CORS Error" في المتصفح
**الحل**:
1. تأكد من أن `CORS_ORIGIN` في Backend يساوي رابط Frontend بالضبط
2. بدون `/` في النهاية
3. يمكن إضافة أكثر من origin بفصلها بفاصلة:
   ```
   CORS_ORIGIN=https://myerp.com,https://myerp.vercel.app
   ```

### ❌ Frontend يظهر شاشة بيضاء
**الحل**: افتح Console المتصفح (F12). في الغالب السبب:
- API URL غير صحيح → تحقق من `VITE_API_URL`
- التوكن منتهي → امسح localStorage واعد تسجيل الدخول
- خطأ في JavaScript → شوف الـ Console

### ❌ خطأ "ECONNREFUSED" عند محاولة الاتصال بقاعدة البيانات
**الحل**:
1. تحقق من أن PostgreSQL service يعمل
2. تحقق من متغيرات DB_HOST, DB_PORT, DB_USER, DB_PASSWORD
3. تأكد من أن DB_SSL=true للإنتاج

### ❌ "No database found" عند بدء Backend
**الحل**: هذا طبيعي في أول تشغيل. شغّل:
```bash
cd backend && node src/config/init.js
```
أو إذا كنت تستخدم PostgreSQL، شغّل schema.pg.sql يدوياً.

### ❌ خطأ "Admin password incorrect"
**الحل**: استخدم المستخدم `admin` وكلمة السر `admin123`.
إذا غيرتها ولا تتذكرها:
```sql
-- PostgreSQL: أدخل مستخدم جديد
INSERT INTO users (username, email, password_hash, full_name, role, is_active)
VALUES ('newadmin', 'new@email.com', '$2a$12$...', 'Admin', 'super_admin', TRUE);
```

---

## ✅ التحقق

### تحقق من Backend
```bash
# استبدل الرابط برابط Backend الفعلي
curl https://expense-erp-api.onrender.com/api/health

# يجب أن تحصل على:
# {"status":"ok","timestamp":"...","uptime":...,"version":"1.0.0"}
```

### تحقق من Frontend
افتح المتصفح على رابط Frontend.
يجب أن:
1. تظهر شاشة تسجيل الدخول (أو معالج الإعداد إذا كان أول مرة)
2. تسجيل الدخول باستخدام `admin` / `admin123`
3. تعمل جميع الصفحات (المصروفات، الموظفين، المشاريع...)

### تحقق من PWA
1. افتح الموقع في Chrome على الهاتف
2. يجب ظهور رسالة "أضف إلى الشاشة الرئيسية" (Add to Home Screen)
3. جرب قطع الإنترنت — يجب أن يظهر الموقع مع بيانات مخزنة

---

## 📝 ملخص سريع (للمستعجل)

```
1. git push إلى GitHub
2. Render → New PostgreSQL ← خذ الرابط
3. Render → New Web Service ← backend
4. شغّل schema.pg.sql على قاعدة البيانات
5. Vercel → New Project ← frontend + VITE_API_URL
6. انتظر 5 دقائق
7. 🎉 موقعك أصبح على الإنترنت!
```

---

## 🆘 دعم إضافي

إذا واجهت أي مشكلة:
1. تحقق من Render logs: Dashboard → expense-erp-api → Logs
2. تحقق من Vercel logs: Dashboard → Project → Deployments → Latest → Logs
3. افتح Browser Console (F12) لرؤية أخطاء JavaScript
4. راجع [استكشاف الأخطاء](#-استكشاف-الأخطاء) أعلاه

---

> **آخر تحديث**: 2026
> **الإصدار**: 1.0.0
> **الترخيص**: جميع الحقوق محفوظة
