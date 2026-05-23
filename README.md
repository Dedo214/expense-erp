# 🏗️ نظام إدارة المصروفات — ERP Expense Management System

> نظام ERP متكامل لإدارة المصروفات لشركات المقاولات — جاهز للإنتاج الفوري.
>
> **[📖 دليل النشر الكامل → DEPLOYMENT.md](./DEPLOYMENT.md)**

---

## 🚀 Deployment Options (نشر فوري)

| Platform | Frontend | Backend | Database | Guide |
|----------|----------|---------|----------|-------|
| **Vercel** + **Render** | ✅ Vercel | ✅ Render | ✅ PostgreSQL | [ابدأ هنا →](./DEPLOYMENT.md#-الخيار-1-render-backend--vercel-frontend) |
| **Railway** | ✅ Static | ✅ Web Service | ✅ PostgreSQL | [→](./DEPLOYMENT.md#-الخيار-2-railway) |
| **VPS + Docker** | ✅ Nginx | ✅ Docker | ✅ PostgreSQL | [→](./DEPLOYMENT.md#-الخيار-3-vps-مع-nginx--docker) |
| **VPS + PM2** | ✅ Nginx | ✅ PM2 | ✅ PostgreSQL | [→](./DEPLOYMENT.md#-الخيار-3-vps-مع-nginx--docker) |

**⬆️ 5 دقائق فقط من GitHub إلى موقع عالمي — اتبع [الدليل الكامل](./DEPLOYMENT.md)**

---

## ✨ المميزات

### Core
- لوحة تحكم مع تحليلات آنية (Dashboard)
- إدارة المصروفات اليومية مع رفع المرفقات
- سير عمل اعتماد (Pending → Approve/Reject)
- إدارة الموظفين والصلاحيات (RBAC)
- إدارة المشاريع والميزانيات
- الخزينة وإدارة السلف والتسويات
- تقارير PDF/Excel

### Technical
| التقنية | الوصف |
|---------|-------|
| **React + Vite** | واجهة أمامية فائقة السرعة |
| **Node.js + Express** | API RESTful قابلة للتوسع |
| **PostgreSQL / SQLite** | DB مرن (SQLite للتطوير، PostgreSQL للإنتاج) |
| **JWT + Refresh Tokens** | مصادقة آمنة |
| **PWA** | تطبيق ويب تقدمي يعمل دون إنترنت |
| **Socket.IO** | إشعارات فورية (Real-time) |
| **RTL + Dark/Light** | دعم كامل للعربية والوضع الليلي |
| **Helmet + Rate Limit** | أمان متكامل |
| **Docker + Compose** | نشر سهل مع الحاويات |

---

## 🖥️ التطوير المحلي

### المتطلبات
- **Node.js 22+** (لـ `node:sqlite`)
- npm 9+

### التشغيل السريع

```bash
# 1. نصب الاعتماديات
cd backend && npm install
cd ../frontend && npm install

# 2. إعداد قاعدة البيانات (SQLite — تلقائي)
cd ../backend
npm run setup    # ينشئ DB والمستخدم الأول

# 3. تشغيل الخوادم (نافذتين)
# Terminal 1:
cd backend && npm run dev
# Terminal 2:
cd frontend && npm run dev
```

افتــح `http://localhost:5173` — المستخدم: `admin` | كلمة السر: `admin123`

> 🎯 **للتطوير المحلي فقط** — SQLite و Vite Proxy يعملان تلقائياً بدون أي إعداد.

---

## 📂 هيكل المشروع

```
expense-erp-system/
├── frontend/           # React + Vite + Tailwind + PWA
│   ├── src/
│   │   ├── pages/      # 17 صفحة
│   │   ├── components/ # Layout, UI, Charts, Forms
│   │   ├── context/    # AuthContext
│   │   └── services/   # API service (axios)
│   └── public/         # Manifest, SW, robots, sitemap
├── backend/            # Node.js + Express + SQLite/PostgreSQL
│   ├── src/
│   │   ├── config/     # DB, Auth, Schema, Init
│   │   ├── controllers/# 9 controllers
│   │   ├── routes/     # 10 route files
│   │   └── middleware/ # Auth, RBAC, Rate Limit, Validation
│   └── data/           # SQLite DB (gitignored)
├── vercel.json         # نشر Vercel
├── render.yaml         # نشر Render (Blueprint)
├── netlify.toml        # نشر Netlify
├── railway.toml        # نشر Railway
├── docker-compose.yml  # PostgreSQL + Backend
├── nginx.conf          # إعدادات Nginx للإنتاج
├── DEPLOYMENT.md       # 📖 دليل النشر الكامل
└── README.md           # هذا الملف
```

---

## 🔐 الحساب الافتراضي

| المستخدم | كلمة السر | الدور |
|----------|-----------|-------|
| `admin` | `admin123` | Super Admin |

> ⚠️ غيّر كلمة السر فور أول تسجيل دخول في الإنتاج.

---

## 🛠️ ملفات الإنتاج المُنشأة

| الملف | الغرض |
|-------|-------|
| [`vercel.json`](./vercel.json) | نشر Frontend على Vercel |
| [`render.yaml`](./render.yaml) | نشر Backend + DB على Render |
| [`netlify.toml`](./netlify.toml) | نشر Frontend على Netlify |
| [`railway.toml`](./railway.toml) | نشر Backend على Railway |
| [`docker-compose.yml`](./docker-compose.yml) | PostgreSQL + Backend بحاويات |
| [`backend/Dockerfile`](./backend/Dockerfile) | حاوية Backend |
| [`backend/.env.production`](./backend/.env.production) | متغيرات بيئة الإنتاج |
| [`backend/src/config/schema.pg.sql`](./backend/src/config/schema.pg.sql) | Schema PostgreSQL |
| [`frontend/.env.production`](./frontend/.env.production) | متغيرات Frontend للإنتاج |
| [`scripts/deploy.sh`](./scripts/deploy.sh) | سكربت بناء إنتاجي |
| [`scripts/setup-production.sh`](./scripts/setup-production.sh) | توليد المفاتيح السرية |
| [`nginx.conf`](./nginx.conf) | إعدادات Nginx متكاملة |

---

## 📊 API Endpoints

### المصادقة
`POST /api/auth/login` · `POST /api/auth/refresh` · `GET /api/auth/profile` · `PUT /api/auth/change-password`

### المصروفات
`GET /api/expenses` · `POST /api/expenses` · `PUT /api/expenses/:id/approve` · `GET /api/expenses/stats` · `GET /api/expenses/export/pdf`

### الموظفين
`GET /api/employees` · `POST /api/employees` · `PATCH /api/employees/:id/toggle-status`

### المشاريع
`GET /api/projects` · `POST /api/projects` · `PUT /api/projects/:id`

### التقارير
`GET /api/reports/dashboard` · `GET /api/reports/expenses` · `GET /api/reports/export/pdf`

> القائمة الكاملة: راجع [شيفرة الـ Routes](./backend/src/routes/).

---

## 📄 الترخيص

جميع الحقوق محفوظة © 2024—2026
