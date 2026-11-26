# 🌾 AgriSmart – Smart Agriculture Management System

> **Tagline:** *Smart Farming Starts Here.*  
> **Course:** Software Engineering and System Design (SESD – 24CS301PC311)  
> **Degree:** B.Tech Computer Science & Engineering (III Year, I Semester)  
> **Institution:** Department of Computer Science & AI, SR University, Warangal, Telangana

---

## 📖 Project Overview

**AgriSmart** is a modern, responsive, full-stack agricultural management web application built to digitize farm operations. It empowers farmers to manage multiple land parcels, track crop lifecycles, schedule water and fertilizer applications, organize daily field chores, and monitor agricultural expenditures through an intuitive SaaS-inspired dashboard.

Built strictly according to university academic standards with clean, readable, and explainable code — with **no bulky frontend frameworks** and complete local data persistence using **SQLite**.

---

## 🛠️ Technology Stack

| Component | Technology | Description |
|---|---|---|
| **Frontend** | HTML5, CSS3, Vanilla JavaScript | Responsive modern interface with CSS variables & Flex/Grid |
| **Icons & Charts**| Font Awesome 6.5 & Chart.js 4.x | Professional agricultural iconography and dynamic canvas charts |
| **Backend** | Node.js & Express.js | Lightweight, modular RESTful API architecture |
| **Database** | SQLite 3 (`better-sqlite3` / native `DatabaseSync`) | Embedded relational database with foreign key integrity |
| **Authentication** | `express-session` & `bcryptjs` | Secure session cookies & cryptographic password hashing |

---

## 🚀 Quick Start Guide

### Option A: Standalone Single-File (Instant Browser Launch - No Setup Needed!)
You can directly open the unified all-in-one file:
👉 **Double-click `AgriSmart_AllInOne.html`** in this folder!  
It bundles **all HTML modules, all CSS styling, and all JavaScript logic** with realistic sample data pre-loaded into a single file that runs in any browser with zero installation.

---

### Option B: Full-Stack Node.js + Express + SQLite Server
Make sure **Node.js** is installed, then run:
```powershell
# 1. Seed Demonstration Data
node seed.js

# 2. Start the Express Web Server
npm start
```
Then visit: `http://localhost:3000` or `http://localhost:3000/app.html` in your web browser.

---

## 🔑 Demonstration Credentials (For Examiners & Evaluation)

| Field | Value |
|---|---|
| **Email Address** | `farmer@agrismart.com` |
| **Password** | `Password@123` |

*(Note: On `login.html`, click the **"Auto Fill"** button to automatically load these demo credentials into the form with one click!)*

---

## 🌿 Core Modules & Features

1. **Landing Page (`index.html`):** Modern startup homepage with hero section, statistics banner, 6 feature highlights, 3-step workflow, and contact feedback.
2. **Authentication (`login.html` & `register.html`):** User registration with password hashing (`bcrypt`), login validation, and protected session state.
3. **Main Dashboard (`dashboard.html`):**
   - 4 Real-time summary cards: Total Farms, Total Crops, Pending Tasks, Monthly Expenses.
   - Live Chart.js visualizations for Crop Acreage and Monthly Spend.
   - Upcoming irrigation schedules with one-click completion.
   - Pending field tasks table.
   - Agro-meteorological weather card and farming tips.
4. **Farm Management (`farms.html`):** Add, search, edit, and delete agricultural plots with soil type, irrigation system, and acreage.
5. **Crop Tracking (`crops.html`):** Track sowing and harvest dates, cultivated area, seasons (Kharif, Rabi, Zaid), and growth stages.
6. **Irrigation Schedules (`irrigation.html`):** Plan watering intervals, water volume in liters, methods (Drip, Sprinkler, Micro-Drip), and status toggling.
7. **Fertilizer Management (`fertilizers.html`):** Record organic manure, chemical, and biofertilizer applications with dosage.
8. **Task Management (`tasks.html`):** Prioritized daily farming checklists with overdue highlighting.
9. **Expense Tracking (`expenses.html`):** Indian Rupee (₹) expense logs across 8 categories with category breakdown doughnut chart.
10. **Reports & Analytics (`reports.html`):** Comprehensive macro-analytics with built-in **Print Report** button for official documentation.
11. **Profile & Settings (`profile.html`):** Update personal details, farm location, and change account password.

---

## 📁 Project Structure

```text
SESD/
├── config/
│   └── database.js         # SQLite connection & schema initializer
├── middleware/
│   └── auth.js             # Session authentication middleware
├── routes/
│   ├── auth.js             # Register, login, session status, logout
│   ├── farms.js            # Farm CRUD operations
│   ├── crops.js            # Crop lifecycle tracking
│   ├── irrigation.js       # Watering schedules & completion
│   ├── fertilizers.js      # Fertilizer applications
│   ├── tasks.js            # Daily farm activities
│   ├── expenses.js         # Financial expense records
│   ├── dashboard.js        # Calculated metrics & chart datasets
│   └── profile.js          # Farmer profile & password changes
├── database/
│   └── agrismart.db        # SQLite database file
├── docs/
│   └── SESD_PROJECT_REPORT.md  # Official college course report with UML diagrams
├── public/
│   ├── css/
│   │   ├── style.css       # Global styling & landing page CSS
│   │   └── dashboard.css   # Dashboard, cards, tables & print CSS
│   ├── js/
│   │   ├── api.js          # Fetch client, toast notifications, formatters
│   │   ├── auth.js         # Authentication logic
│   │   ├── dashboard.js    # Dashboard stats & Chart.js charts
│   │   ├── farms.js        # Farm cards & modals
│   │   ├── crops.js        # Crop data table & filters
│   │   ├── irrigation.js   # Irrigation schedules
│   │   ├── fertilizers.js  # Fertilizer logs
│   │   ├── tasks.js        # Task checklist
│   │   ├── expenses.js     # Expense management & calculations
│   │   ├── reports.js      # Analytics & print formatting
│   │   └── profile.js      # User settings
│   ├── index.html          # Landing homepage
│   ├── login.html          # Login portal
│   ├── register.html       # Farmer registration
│   ├── dashboard.html      # Main dashboard
│   ├── farms.html          # Farm management
│   ├── crops.html          # Crop lifecycle
│   ├── irrigation.html     # Irrigation schedules
│   ├── fertilizers.html    # Fertilizer logs
│   ├── tasks.html          # Farming tasks
│   ├── expenses.html       # Agricultural expenses
│   ├── reports.html        # Reports & analytics
│   └── profile.html        # Profile & settings
├── test-verify.js          # Automated 23-point system test suite
├── seed.js                 # Demonstration data generator
├── server.js               # Express application server
├── package.json            # Project manifest & scripts
├── .env.example            # Environment variables template
├── .gitignore              # Git ignore rules
└── README.md               # Project documentation
```

---

## 🧪 Automated Testing

AgriSmart includes an automated 23-point test suite checking schema creation, encryption, multi-tenant data isolation, and calculations:
```powershell
node test-verify.js
```
Expected output:
```text
📊 Test Results: 23 / 23 assertions passed (100%)
```

---

## 📄 Academic Project Report

The complete, university-compliant Course Project Report matching the SR University format with all Mermaid UML diagrams (Architecture, Use Case, Class, Sequence, and Activity) is located in:
👉 [`docs/SESD_PROJECT_REPORT.md`](docs/SESD_PROJECT_REPORT.md)

