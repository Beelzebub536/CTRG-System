# CTRG Two-Stage Research Grant Review Management System

A web-based system to manage the complete lifecycle of CTRG grant proposals at NSU, supporting a two-stage review process, reviewer assignment, revision handling, and final grant approval.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 |
| Language | TypeScript |
| Styling | Tailwind CSS v4 + shadcn/ui |
| Database | PostgreSQL (via Prisma ORM) |
| Authentication | Better Auth |
| Email | Nodemailer (Gmail SMTP) |
| Scheduled Jobs | cron-job.org |

---

## Prerequisites

Make sure the following are installed on your machine before proceeding:

- **Node.js** v18 or higher → [https://nodejs.org](https://nodejs.org)
- **npm** v9 or higher (comes with Node.js)
- A modern web browser (Chrome, Firefox, Edge)

You do **not** need to install PostgreSQL locally. The database is hosted online (see Step 2).

---

## Step 1 — Get the Code
Unzip the provided archive into a folder of your choice:


## Step 2 — Set Up the Database (Prisma Postgres)

The application uses a hosted Prisma Postgres database. You need to create a free database on the [Prisma Data Platform](https://www.prisma.io/data-platform).

### 2a — Create a Prisma Online Database

1. Go to the [Prisma Console](https://www.prisma.io/data-platform) and sign in with GitHub or Google.  
2. Click **New Project** and give it a name (e.g., `ctrg-db`).  
3. Choose **Prisma Postgres** as your database product.  
4. Select the region closest to your deployment (e.g., US East, Europe, or Asia Pacific).  
5. Click **Create Project** and wait until the database status shows **ready**.

### 2b — Get Your Connection Links

Once your database is ready, you need **two URLs**:

- **Accelerate URL (`DATABASE_URL`)** — used by the app at runtime for high-performance queries:  
  1. Click **Connect to your database** in the project dashboard.  
  2. Generate a new connection string.  
  3. Copy the string starting with:  
     ```
     prisma+postgres://accelerate.prisma-data.net/?api_key=...
     ```

- **Direct Database URL (`DIRECT_DATABASE_URL`)** — used by Prisma migrations and administrative tools:  
  1. In the same **Connect to your database** section, generate credentials for a Direct TCP connection.  
  2. Copy the string starting with:  
     ```
     postgres://user:password@db.prisma.io:5432/db_name?sslmode=require
     ```

### 2c — Notes

> **Why two URLs?**  
> The Accelerate URL is optimized for your app’s runtime queries, while the direct URL is required for Prisma commands like migrations and seeding, which need a persistent connection.

These two URLs will be added to your `.env` file in **Step 5** as `DATABASE_URL` and `DIRECT_DATABASE_URL`.

---

## Step 3 — Set Up Gmail for Email Sending

The system sends emails for reviewer invitations, notifications, and password resets. You need a Gmail account with an **App Password**.

> **Important:** You must use an **App Password**, not your regular Gmail password. App Passwords are required when 2-Step Verification is enabled on your Google account.

**To generate a Gmail App Password:**

1. Go to your Google Account → [https://myaccount.google.com](https://myaccount.google.com)
2. Navigate to **Security** → **2-Step Verification** (enable it if not already on)
3. Scroll down and click **"App passwords"**
4. Select **"Mail"** as the app and **"Other"** as the device (name it `CTRG`)
5. Click **"Generate"** — copy the 16-character password shown

You will use your Gmail address as `GMAIL_USER` and this 16-character password as `GMAIL_PASS`.

---

## Step 4 — Set Up Google OAuth (Sign in with Google)

This enables the "Sign in with Google" button on the login page.

1. Go to [https://console.cloud.google.com](https://console.cloud.google.com) and sign in.
2. Create a new project (or select an existing one).
3. Navigate to **APIs & Services** → **OAuth consent screen**:
   - Choose **External** and fill in the app name (e.g., `CTRG System`) and your email.
   - Save and continue through all steps.
4. Navigate to **APIs & Services** → **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**:
   - Application type: **Web application**
   - Name: `CTRG`
   - Under **Authorized JavaScript origins**, add:
     ```
     http://localhost:3000
     ```
   - Under **Authorized redirect URIs**, add:
     ```
     http://localhost:3000/api/auth/callback/google
     ```
5. Click **Create** — you will receive a **Client ID** and **Client Secret**. Copy both.

---

## Step 5 — Configure Environment Variables

In the root of the project folder, create a file named **`.env`** (no extension) and paste the following, replacing each placeholder with your actual values:

```env
# ── Application ──────────────────────────────────────────────
NEXT_PUBLIC_APP_URL=http://localhost:3000

# ── Database (from Step 2) ───────────────────────────────────
# Accelerate URL — used by the app at runtime
DATABASE_URL="prisma+postgres://accelerate.prisma-data.net/?api_key=your_api_key"

# Direct URL — used by Prisma migrations
DIRECT_DATABASE_URL="postgres://user:password@db.prisma.io:5432/db_name?sslmode=require"

# ── Authentication (Better Auth) ─────────────────────────────
# A long random secret string — generate one with the command below
BETTER_AUTH_SECRET=your_random_secret_here
BETTER_AUTH_URL=http://localhost:3000

# ── Email / Gmail SMTP (from Step 3) ─────────────────────────
GMAIL_USER=your_gmail_address@gmail.com
GMAIL_PASS=your_16_character_app_password

# ── Cron Job Security (from Step 7) ──────────────────────────
CRON_SECRET=your_cron_secret_here

# ── Google OAuth (from Step 4) ───────────────────────────────
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
```

**To generate `BETTER_AUTH_SECRET`**, run this in your terminal:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the output and paste it as the value for `BETTER_AUTH_SECRET`.

**To generate `CRON_SECRET`**, run the same command again (use a different value):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Step 6 — Install Dependencies and Set Up the Database

Open a terminal in the project root folder and run the following commands **in order**:

### 6a — Install npm packages

```bash
npm install
```

This will install all dependencies. The `postinstall` script will also automatically run `prisma generate` to set up the Prisma client.

### 6b — Push the database schema

This creates all the required tables in your Prisma database:

```bash
npx prisma migrate deploy
```

If this is a fresh setup with no existing migrations, use this instead:

```bash
npx prisma db push
```

### 6c — Seed the database (create the first admin account)

This creates the default **SRC Chair (Admin)** account:

```bash
npx prisma db seed
```

The default credentials are:

| Field | Value |
|---|---|
| Email | `admin@nsu.edu` |
| Password | `1111111.` |

> **Important:** Log in immediately after setup and change this password from the Profile page.

You can also set custom seed credentials by adding these to your `.env` before seeding:

```env
SEED_ADMIN_EMAIL=your_admin@yourdomain.com
SEED_ADMIN_PASSWORD=YourStrongPassword!
```

---

## Step 7 — Set Up the Deadline Enforcement Cron Job

The system automatically flags proposals whose revision deadlines have passed. This is powered by a scheduled HTTP request to:

```
GET /api/admin/cron/enforce-deadlines
```

This endpoint is protected by the `CRON_SECRET` you set in `.env`.

### Using cron-job.org (recommended, free)

1. Go to [https://cron-job.org](https://cron-job.org) and create a free account.
2. Click **"Create cronjob"**.
3. Fill in the details:
   - **Title**: `CTRG Deadline Enforcer`
   - **URL**: `http://localhost:3000/api/admin/cron/enforce-deadlines`
     *(Replace `localhost:3000` with your deployed domain if hosting online)*
   - **Schedule**: Every day at midnight — set to `0 0 * * *`
4. Under **"Advanced"** → **"Request headers"**, add:
   - Header name: `x-cron-secret`
   - Header value: *(the value you set for `CRON_SECRET` in your `.env`)*
5. Save the cron job and enable it.

> **Note:** cron-job.org cannot reach `localhost`. To test locally, you can use a tunneling tool like [ngrok](https://ngrok.com) to expose your local server, or simply trigger the endpoint manually from your browser while logged in as admin.

---

## Step 8 — Run the Application

```bash
npm run dev
```

Open your browser and go to:

```
http://localhost:3000
```

Log in with the seeded admin credentials:
- **Email:** `admin@nsu.edu`
- **Password:** `1111111.`

---

## Step 9 — Build for Production (Optional)

If you want to run the production build instead of the development server:

```bash
npm run build
npm start
```

The app will be available at `http://localhost:3000`.

---

## User Roles & How to Access Them

| Role | How to get it | Dashboard path |
|---|---|---|
| **SRC Chair (Admin)** | Created via seed script | `/admin/dashboard` |
| **Reviewer** | Invited by the SRC Chair via the Invite page | `/reviewer/dashboard` |
| **PI (Applicant)** | Self-registered, then selects PI role from profile | `/pi/dashboard` |

After logging in, users with multiple roles can switch their active role from the navigation bar.

---

## Project Folder Structure (Overview)

```
CTRG-System/
├── prisma/
│   ├── schema.prisma        # Database schema
│   └── seed.ts              # Admin account seeder
├── src/
│   ├── app/
│   │   ├── (auth)/          # Login, signup, password reset pages
│   │   ├── (main)/
│   │   │   ├── admin/       # SRC Chair pages
│   │   │   ├── reviewer/    # Reviewer pages
│   │   │   └── pi/          # PI pages
│   │   └── api/             # All API routes
│   └── lib/
│       ├── auth.ts          # Better Auth configuration
│       └── prisma.ts        # Prisma client
├── .env                     # ← You create this (see Step 5)
├── package.json
└── README.md
```

---

## Troubleshooting

**`prisma generate` errors after install**
Run `npx prisma generate` manually from the project root.

**Database connection errors**
Double-check that `DATABASE_URL` and `DIRECT_DATABASE_URL` in your `.env` are correct and that your Prisma database project is active (free tier projects may pause after inactivity — just visit the Prisma console to wake it up).

**Google sign-in not working**
Make sure the redirect URI `http://localhost:3000/api/auth/callback/google` is added exactly as shown in your Google Cloud Console OAuth settings.

**Emails not sending**
Confirm that `GMAIL_PASS` is a 16-character App Password and not your normal Gmail password. Also ensure 2-Step Verification is enabled on the Gmail account.

**Cron job returning 401**
The `x-cron-secret` header value must exactly match the `CRON_SECRET` in your `.env`.

---

## Summary Checklist

- [ ] Node.js 18+ installed
- [ ] Project unzipped
- [ ] Prisma database created → `DATABASE_URL` and `DIRECT_DATABASE_URL` obtained
- [ ] Gmail App Password generated → `GMAIL_USER` and `GMAIL_PASS` set
- [ ] Google OAuth credentials created → `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` set
- [ ] `BETTER_AUTH_SECRET` and `CRON_SECRET` generated
- [ ] `.env` file created with all values filled in
- [ ] `npm install` completed
- [ ] `npx prisma migrate deploy` (or `db push`) completed
- [ ] `npx prisma db seed` completed
- [ ] `npm run dev` — app running at `http://localhost:3000`
- [ ] cron-job.org job configured (for deadline enforcement)