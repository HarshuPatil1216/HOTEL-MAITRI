# Cloud Deployment, Hosting Cost & Maintenance Guide — Hotel Maitri

This system is designed for **24/7 Cloud Hosting** so your personal laptop never needs to stay powered on.

---

## 1. Recommended Cloud Architecture & Cost Breakdown

| Layer | Recommended Provider | Free Tier & Limits | Production 24/7 Plan & Est. Monthly Cost |
|---|---|---|---|
| **Managed PostgreSQL Database** | **Neon** (neon.tech) or **Supabase** | **\$0/mo** (Neon: 0.5 GB storage, SSL, persistent data; auto-suspends compute after 5 min idle, wakes in ~1s) | **\$0–\$19/mo** (Neon Free works for small/medium restaurants; Launch \$19/mo for zero cold wake + point-in-time recovery) |
| **Spring Boot Backend + WebSocket** | **Railway** or **Render** | **Render Free**: \$0/mo, 750 hrs, **sleeps after 15 min idle** (30–50s cold start, interrupts Kitchen WebSocket). **Railway Trial**: \$5 one-time credit. | **Render Starter (\$7/mo)** or **Railway Hobby (\$5/mo + usage ~\$5–\$8/mo)** — **Always-on 24/7, zero sleep, full WebSocket support** |
| **React Frontend (HTTPS CDN)** | **Vercel** or **Cloudflare Pages** | **\$0/mo** (Global CDN, auto-HTTPS, unlimited deployments, 100 GB bandwidth/mo) | **\$0/mo** (Hobby/Free covers a single restaurant easily) |
| **Menu Image Storage (Optional)** | **Cloudinary** | **\$0/mo** (25 GB storage + 25 GB bandwidth/mo) | **\$0/mo** |

**Recommended Total Monthly Cost for 24/7 Real Restaurant Use:**
- **\$5 – \$7 / month** (Vercel Free + Neon Free PostgreSQL + Render Starter \$7/mo or Railway Hobby ~\$5–\$7/mo)

---

## 2. Accounts & Credentials Required From You

Before deploying live, you will need:
1. **GitHub Account** (to push this repository for automatic CI/CD builds)
2. **Neon** (or Supabase/Render Postgres) account -> provides `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`
3. **Render** or **Railway** account -> hosts `backend/Dockerfile`
4. **Vercel** (or Netlify / Render Static Site) account -> hosts `frontend/`
5. *(Optional)* **Cloudinary** account -> only if you want direct file upload for food photos (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`). Otherwise, pasting any HTTPS image URL works out of the box.

> **Security Rule:** Never commit `.env`, database passwords, or `JWT_SECRET` to GitHub. Set them strictly in the Cloud Provider's Environment Variables dashboard.

---

## 3. Step-by-Step Deployment Instructions

### Step A — Create Managed PostgreSQL Database (Neon)
1. Sign in to [Neon](https://neon.tech) and create a project named `hotel-maitri`.
2. Copy the PostgreSQL connection details and format the JDBC URL:
   ```
   SPRING_DATASOURCE_URL=jdbc:postgresql://<your-neon-host>/<dbname>?sslmode=require
   SPRING_DATASOURCE_USERNAME=<your-neon-user>
   SPRING_DATASOURCE_PASSWORD=<your-neon-password>
   ```
3. On first boot, **Flyway** (`V1__init_schema.sql` & `V2__seed_initial_data.sql`) automatically creates all 16 tables, indexes, roles, default tables (1–8), and initial menu items.

### Step B — Deploy Spring Boot Backend (Render or Railway)
1. Push this repository to GitHub (private repo recommended).
2. On **Render** -> *New +* -> *Web Service* -> Connect repo -> Root Directory: `backend` -> Runtime: `Docker`.
   *(Or use `render.yaml` Blueprint at repo root).*
3. Set Health Check Path: `/api/health`.
4. Add **Environment Variables** in Render/Railway:
   - `SPRING_PROFILES_ACTIVE=prod`
   - `SPRING_DATASOURCE_URL=<Neon JDBC URL>`
   - `SPRING_DATASOURCE_USERNAME=<Neon User>`
   - `SPRING_DATASOURCE_PASSWORD=<Neon Password>`
   - `JWT_SECRET=<Generate a 64+ character random string>`
   - `FRONTEND_BASE_URL=https://<your-vercel-domain>.vercel.app`
   - `CORS_ALLOWED_ORIGINS=https://<your-vercel-domain>.vercel.app`
   - `APP_BOOTSTRAP_ENABLED=true`
   - `BOOTSTRAP_MANAGER_USERNAME=manager`
   - `BOOTSTRAP_MANAGER_PASSWORD=<Strong Password>`
   - `BOOTSTRAP_CHEF_USERNAME=chef`
   - `BOOTSTRAP_CHEF_PASSWORD=<Strong Password>`
   - `BOOTSTRAP_WAITER_USERNAME=waiter`
   - `BOOTSTRAP_WAITER_PASSWORD=<Strong Password>`
   - `BOOTSTRAP_WAITER_PIN=<4-6 digit PIN>`
5. Deploy and verify `https://<your-backend>.onrender.com/api/health` returns `{"status":"UP"}`.

### Step C — Deploy React Frontend (Vercel)
1. On **Vercel** -> *Add New Project* -> Import GitHub repo -> Set **Root Directory** to `frontend`.
2. Framework Preset: `Vite`. Build Command: `npm run build`. Output Directory: `dist`.
3. Add **Environment Variables**:
   - `VITE_API_BASE_URL=https://<your-backend>.onrender.com`
   - `VITE_WS_URL=https://<your-backend>.onrender.com/ws`
4. Deploy! Copy your live Vercel HTTPS URL and ensure it matches `FRONTEND_BASE_URL` and `CORS_ALLOWED_ORIGINS` on the backend.

---

## 4. Staff Login & QR Code Setup

1. Open `https://<your-frontend-domain>/login`.
2. Log in as **Manager** using `BOOTSTRAP_MANAGER_USERNAME` and `BOOTSTRAP_MANAGER_PASSWORD`.
3. Go to **Staff & Audit Logs** to create individual staff accounts (passwords + Waiter PINs) and change initial bootstrap passwords.
4. Go to **Restaurant Settings** to configure your Restaurant Name, Logo URL, Address, GSTIN, GST %, and UPI ID.
5. Go to **Tables & QR Codes**:
   - Add or customize tables.
   - Click **QR Code** on each table -> **Download PNG** -> print and laminate for each table!
   - Each QR encodes `https://<your-frontend-domain>/menu?t=<unique-qr-token>`.

---

## 5. Database Backup & Maintenance Guide

- **Automated Backups**: Enable daily automated snapshots in Neon/Supabase/Render Postgres.
- **Manual Logical Backup**:
  ```bash
  pg_dump "postgresql://<user>:<pass>@<host>/<db>?sslmode=require" -Fc -f hotel_maitri_backup.dump
  ```
- **Restore**:
  ```bash
  pg_restore -d "postgresql://<user>:<pass>@<host>/<db>?sslmode=require" --clean --if-exists hotel_maitri_backup.dump
  ```
- **Data Safety**: Production data is never wiped on redeploy (`spring.jpa.hibernate.ddl-auto=validate`, `Flyway` versioned migrations only).
