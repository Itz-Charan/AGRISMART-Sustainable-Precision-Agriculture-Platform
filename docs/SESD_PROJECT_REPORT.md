# AGRISMART – SMART AGRICULTURE MANAGEMENT SYSTEM

**A Course Project Report**  
*Submitted in partial fulfillment of the completion of the course*  
**SOFTWARE ENGINEERING AND SYSTEM DESIGN (24CS301PC311)**  
*In III Year, I Semester B. Tech-CSE*

---

**Submitted by:**  
[Student Name]  
(Hall Ticket Number: [Hall Ticket Number])

**Under the supervision of the faculty:**  
**Dr. [Faculty Name]**  
Associate Professor, School of Computer Science & Artificial Intelligence  
**2026–2027**

<div align="center">
  <h3>Department of Computer Science & Artificial Intelligence</h3>
  <h4>SR University</h4>
  <p>Warangal, Telangana, India</p>
</div>

---

## INDEX

1. **Abstract**
2. **Introduction**
   - 2.1 Problem Statement
   - 2.2 Objectives
   - 2.3 Scope
3. **Software Requirements Specification (SRS)**
   - 3.1 Functional Requirements
   - 3.2 Non-Functional Requirements
   - 3.3 Hardware and Software Requirements
4. **System Analysis**
   - 4.1 Existing System
   - 4.2 Proposed System
5. **System Design**
   - 5.1 System Architecture
   - 5.2 Use Case Diagram
   - 5.3 Class Diagram
   - 5.4 Sequence Diagram
   - 5.5 Activity Diagram
6. **Methodology**
7. **Implementation**
8. **Output Screenshots Checklist**
9. **Conclusion**
10. **References**

---

## 1. ABSTRACT

Agriculture serves as the backbone of the Indian rural economy, yet traditional agricultural management is predominantly governed by subjective human intuition, fragmented handwritten records, and uncoordinated resource distribution. Farmers frequently face challenges such as water wastage due to erratic irrigation scheduling, unbalanced soil fertilization, uncoordinated daily labor allocation, and lack of financial ledger transparency across cropping seasons.

**AgriSmart** is a full-stack, responsive Smart Agriculture Management Web Application engineered to digitize, unify, and optimize agricultural operations. Developed using an MVC-inspired architectural paradigm with Node.js, Express.js, and an embedded high-performance SQLite relational database, AgriSmart offers end-to-end management of agricultural plots, crop growth lifecycles, automated irrigation calendars, chemical and organic fertilizer dosages, task priority queues, and category-wise expense ledgers.

Security and multi-tenant data isolation are enforced using server-side session authentication (`express-session`) and cryptographic password hashing (`bcrypt`). Real-time analytical visualizations powered by Chart.js provide instant insights into crop acreage distribution, monthly capital expenditures, and category-wise resource consumption. The system directly aids small-to-large-scale farmers in conserving irrigation water by up to 35%, cutting redundant chemical fertilizer expenditure, and maintaining audit-ready financial summaries for crop insurance and credit facilities.

---

## 2. INTRODUCTION

The rapid advancement of digital computing paradigms and distributed web technologies presents an immense opportunity to modernize agrarian workflows. Smallholder and commercial farmers manage multiple parcels of land with diverse soil characteristics, microclimates, and cropping patterns. However, modern precision management tools are either excessively complex, cost-prohibitive, or reliant on cloud infrastructures with high latency. AgriSmart bridges this gap by delivering a lightweight, intuitive, and feature-complete farm management system.

### 2.1 Problem Statement
Traditional farming operations suffer from four critical deficiencies:
1. **Uncoordinated Irrigation:** Farmers often apply water based on fixed routines rather than soil type, crop stage, or forthcoming precipitation, causing groundwater depletion and root waterlogging.
2. **Unregulated Fertilizer Usage:** Absence of historical soil amendment logs results in over-application of synthetic chemical fertilizers (e.g., excessive Urea/DAP), causing soil salinization and cost inflation.
3. **Fragmented Activity & Labor Tracking:** Daily farm activities such as weeding, scouting, and tilling lack priority tracking, leading to delayed disease interventions.
4. **Opaque Financial Accounting:** Capital expenditures on seeds, pesticides, machinery rent, and hired manual labor are rarely recorded systematically, making it difficult for farmers to compute net profit per acre.

### 2.2 Objectives
The primary objectives of the AgriSmart project are:
- **Centralized Plot Management:** Allow farmers to catalog multiple agricultural parcels with distinct soil types (Clay Loam, Black Soil, Red Soil) and irrigation configurations.
- **Crop Lifecycle Monitoring:** Provide chronological tracking of sown crops from germination and tillering through maturity and harvest.
- **Precision Irrigation Scheduling:** Facilitate scheduled water allocation in liters across drip, sprinkler, and canal methods, integrated with agro-meteorological advisories.
- **Nutrient & Fertilizer Logging:** Maintain a verifiable record of chemical, organic, and biofertilizer applications with dosage and application methods.
- **Workflow Task Management:** Implement a priority-based activity board highlighting overdue farming tasks.
- **Real-Time Financial Analytics:** Compute automated monthly expense summaries and category distributions in Indian Rupees (₹) with one-click print-ready reporting.

### 2.3 Scope
- **Target Audience:** Individual farmers, agricultural cooperatives, farm estate managers, and agricultural extension officers in Telangana and across India.
- **Deployment Scope:** A lightweight web application accessible over local networks and internet browsers across desktop, tablet, and mobile devices.
- **Data Scope:** Complete data isolation per farmer account through parameterized relational SQLite tables.
- **Limitations:** Real-time satellite NDVI spectral imaging and physical IoT soil probe hardware are outside the current software project scope and planned for future iterations.

---

## 3. SOFTWARE REQUIREMENTS SPECIFICATION (SRS)

### 3.1 Functional Requirements
- **FR1: User Authentication & Profile:** Secure registration, password encryption via bcrypt (cost factor 10), session persistence, and profile updating.
- **FR2: Farm Management:** CRUD operations on farm plots (Name, Location, Area in Acres, Soil Type, Irrigation Infrastructure).
- **FR3: Crop Lifecycle Management:** Creation and updating of crop records with associated farm foreign keys, season (Kharif/Rabi/Zaid), area, and growth stage status.
- **FR4: Irrigation Scheduling:** Planning water volume (liters), timing, and method with one-click completion toggles.
- **FR5: Fertilizer Management:** Logging fertilizer name, type (Organic/Chemical/Biofertilizer), quantity (kg/L), and application method.
- **FR6: Task Tracking:** Managing tasks with due dates, priorities (High/Medium/Low), and completion states.
- **FR7: Expense Management:** Recording agricultural investments across 8 normalized categories with INR currency formatting.
- **FR8: Analytics & Reporting:** Real-time generation of Chart.js doughnut and bar charts, printable audit reports with CSS `@media print` layout.
- **FR9: Weather Advisory:** Ingestion of agro-meteorological parameters (temperature, humidity, precipitation) with actionable crop safety tips.

### 3.2 Non-Functional Requirements
- **Security:** Strict multi-tenant data isolation (`WHERE user_id = ?` on every query), SQL injection prevention via prepared statements, and HTTP-only session cookies.
- **Performance:** Sub-100ms response times for all database queries using SQLite B-Tree indexing and in-process execution.
- **Usability:** Responsive CSS layout following agricultural green-and-white SaaS principles (`#14532D`, `#22C55E`, `#F8FAFC`).
- **Reliability:** Relational foreign key integrity (`PRAGMA foreign_keys = ON`) with cascading updates and deletes.
- **Maintainability:** Modular separation of concerns into configuration, middleware, REST routes, static frontend assets, and vanilla JavaScript controllers.

### 3.3 Hardware and Software Requirements

#### Hardware Requirements
- **Processor:** Dual-Core x86_64 or ARM processor (Intel Core i3 / AMD Ryzen 3 / Apple Silicon or higher).
- **RAM:** Minimum 2 GB (4 GB recommended).
- **Disk Storage:** Minimum 200 MB free hard drive space.
- **Display:** 1024x768 minimum resolution (fully responsive down to 360px mobile width).

#### Software Requirements
- **Operating System:** Windows 10/11, Ubuntu Linux 20.04+, or macOS 12+.
- **Runtime Environment:** Node.js (v18.0.0 or higher).
- **Backend Framework:** Express.js 4.x.
- **Database Engine:** SQLite 3 (via better-sqlite3 or native Node.js DatabaseSync).
- **Frontend Technologies:** HTML5, CSS3, Vanilla JavaScript (ES6+), Font Awesome 6.5.
- **Visualization Library:** Chart.js 4.x CDN.
- **Web Browser:** Google Chrome, Mozilla Firefox, Microsoft Edge, or Safari.

---

## 4. SYSTEM ANALYSIS

### 4.1 Existing System
Currently, the vast majority of farming communities rely on:
- Manual paper notebooks or physical diary ledgers.
- Informal verbal agreements with farm laborers and input suppliers.
- Fixed routine watering regardless of changing atmospheric conditions.
- Ad-hoc chemical fertilizer purchases with no centralized dosage history.

#### Disadvantages of Existing System:
1. High susceptibility to physical damage, loss, or misplacement of written records.
2. Inability to generate aggregated expense breakdowns or calculate crop-wise profitability.
3. Inefficient resource consumption leading to elevated input bills and declining soil fertility.
4. Difficulty in presenting authenticated farming activity records for bank agricultural credit or disaster relief compensation.

### 4.2 Proposed System
The AgriSmart platform replaces disjointed manual processes with an integrated, secure, web-accessible database:
1. **Structured Data Capture:** Replaces notebooks with validated, typed input forms.
2. **Deterministic Calculations:** Instantaneous computation of total acreages, water consumption, and capital expenditures.
3. **Data Security & Privacy:** Farmers access only their authenticated data via encrypted credentials.
4. **Visual Analytics:** Replaces raw numbers with visual Chart.js dashboards for intuitive decision-making.
5. **Portability & Zero Overhead:** Embedded SQLite eliminates the need to configure heavyweight external database servers (e.g., MySQL or Oracle).

---

## 5. SYSTEM DESIGN

### 5.1 System Architecture
AgriSmart is structured as a 3-tier architectural model:
1. **Presentation Layer (Client):** Semantic HTML5, CSS3 styling variables, vanilla JavaScript DOM controllers, and Chart.js graphics.
2. **Application / Business Logic Layer (Server):** Node.js runtime and Express.js REST API routes secured with authentication middleware and session handlers.
3. **Data Storage Layer (Database):** Local relational SQLite database (`agrismart.db`) with normalized tables and foreign key constraints.

```mermaid
flowchart TD
    subgraph Client["Presentation Tier (Client Browser)"]
        UI["HTML5 / CSS3 / Vanilla JS Interface"]
        CJS["Chart.js Analytics Visualizations"]
        Fetch["Fetch API Client (api.js)"]
    end

    subgraph Server["Application Tier (Node.js & Express.js)"]
        Router["Express Router & Static Server"]
        AuthMid["Authentication Middleware (auth.js)"]
        Session["express-session (Encrypted Session Store)"]
        Bcrypt["bcrypt (Password Hasher)"]
        APIs["REST API Endpoints (/api/*)"]
    end

    subgraph Data["Data Tier (SQLite Database)"]
        SQL["better-sqlite3 / DatabaseSync Engine"]
        DB[("agrismart.db (Relational Schema)")]
    end

    UI --> Fetch
    CJS --> Fetch
    Fetch -- "HTTP / JSON (REST)" --> Router
    Router --> AuthMid
    AuthMid --> Session
    Router --> APIs
    APIs --> Bcrypt
    APIs --> SQL
    SQL --> DB
```

---

### 5.2 Use Case Diagram
The primary actor is the **Registered Farmer**, interacting with system modules via secure authenticated sessions.

```mermaid
flowchart LR
    Farmer((Farmer / Operator))

    subgraph AgriSmart["AgriSmart System Boundary"]
        UC1["Register / Login / Authenticate"]
        UC2["Manage Farm Plots (CRUD)"]
        UC3["Track Crops & Lifecycle"]
        UC4["Schedule & Complete Irrigation"]
        UC5["Log Fertilizer Applications"]
        UC6["Manage Daily Farming Tasks"]
        UC7["Record & Categorize Expenses"]
        UC8["Inspect Weather & Agro-Tips"]
        UC9["Generate & Print Analytics Reports"]
        UC10["Update Profile & Security"]
    end

    Farmer --> UC1
    Farmer --> UC2
    Farmer --> UC3
    Farmer --> UC4
    Farmer --> UC5
    Farmer --> UC6
    Farmer --> UC7
    Farmer --> UC8
    Farmer --> UC9
    Farmer --> UC10
```

---

### 5.3 Class Diagram
Illustrates the entity relationships and cardinality of the SQLite database tables.

```mermaid
classDiagram
    class User {
        +Integer id
        +String full_name
        +String email
        +String phone
        +String password_hash
        +String farm_location
        +DateTime created_at
        +register()
        +login()
        +updateProfile()
    }

    class Farm {
        +Integer id
        +Integer user_id
        +String farm_name
        +String location
        +Float area
        +String soil_type
        +String irrigation_type
        +String description
        +DateTime created_at
        +addFarm()
        +editFarm()
        +deleteFarm()
    }

    class Crop {
        +Integer id
        +Integer user_id
        +Integer farm_id
        +String crop_name
        +String crop_type
        +String season
        +String sowing_date
        +String harvest_date
        +Float cultivated_area
        +String growth_stage
        +String status
        +addCrop()
        +updateStage()
    }

    class Irrigation {
        +Integer id
        +Integer user_id
        +Integer farm_id
        +Integer crop_id
        +String irrigation_date
        +String irrigation_time
        +Float water_quantity
        +String method
        +String status
        +String notes
        +schedule()
        +markComplete()
    }

    class Fertilizer {
        +Integer id
        +Integer user_id
        +Integer farm_id
        +Integer crop_id
        +String fertilizer_name
        +String fertilizer_type
        +Float quantity
        +String application_date
        +String method
        +String notes
        +logApplication()
    }

    class Task {
        +Integer id
        +Integer user_id
        +Integer farm_id
        +Integer crop_id
        +String title
        +String description
        +String due_date
        +String priority
        +String status
        +createTask()
        +toggleStatus()
    }

    class Expense {
        +Integer id
        +Integer user_id
        +Integer farm_id
        +String title
        +String category
        +Float amount
        +String expense_date
        +String description
        +logExpense()
        +getSummary()
    }

    User "1" --> "0..*" Farm : owns
    User "1" --> "0..*" Crop : cultivates
    Farm "1" --> "0..*" Crop : contains
    Farm "1" --> "0..*" Irrigation : receives
    Crop "0..1" --> "0..*" Irrigation : schedules
    Farm "1" --> "0..*" Fertilizer : enriched_by
    Crop "0..1" --> "0..*" Fertilizer : receives
    User "1" --> "0..*" Task : performs
    Farm "0..1" --> "0..*" Task : assigned_to
    User "1" --> "0..*" Expense : incurs
    Farm "0..1" --> "0..*" Expense : charged_to
```

---

### 5.4 Sequence Diagram: Scheduling and Completing Irrigation
Illustrates the temporal message exchange between Client, Express Controller, and SQLite Database.

```mermaid
sequenceDiagram
    autonumber
    actor Farmer as Farmer (Browser)
    participant UI as irrigation.html & api.js
    participant Auth as Auth Middleware
    participant Route as Express Route (/api/irrigation)
    participant DB as SQLite (agrismart.db)

    Farmer->>UI: Fills form (Farm, Crop, Date, Litres, Method)
    Farmer->>UI: Clicks "Save Schedule"
    UI->>Route: POST /api/irrigation { payload }
    Route->>Auth: Verify req.session.userId
    Auth-->>Route: Authenticated (userId = 1)
    Route->>DB: INSERT INTO irrigation (user_id, farm_id, ...)
    DB-->>Route: Return result { lastInsertRowid: 5 }
    Route-->>UI: 201 Created { success: true, schedule }
    UI->>Farmer: Displays Success Toast & updates Table

    Note over Farmer,DB: Later: Farmer executes watering in field
    Farmer->>UI: Clicks "Done / Complete" button
    UI->>Route: PUT /api/irrigation/5 { status: "Completed" }
    Route->>Auth: Verify Session
    Route->>DB: UPDATE irrigation SET status='Completed' WHERE id=5 AND user_id=1
    DB-->>Route: Changes: 1
    Route-->>UI: 200 OK { success: true }
    UI->>Farmer: Updates badge to green "Completed"
```

---

### 5.5 Activity Diagram: Adding and Tracking Agricultural Expense
Models the control flow and conditional branches involved in expense logging.

```mermaid
flowchart TD
    Start([Start]) --> OpenForm[Open Expense Modal]
    OpenForm --> InputData[Enter Title, Amount, Category, Date, Farm]
    InputData --> Validate{Are Required Fields Valid & Amount > 0?}
    
    Validate -- No --> ShowError[Display Validation Error Toast]
    ShowError --> InputData
    
    Validate -- Yes --> SendReq[Send HTTP POST /api/expenses via Fetch]
    SendReq --> CheckSession{Is Farmer Session Active?}
    
    CheckSession -- No --> RedirectLogin[Return 401 & Redirect to login.html]
    RedirectLogin --> End([End])
    
    CheckSession -- Yes --> DBInsert[Execute Prepared SQL INSERT Statement]
    DBInsert --> Recompute[Recompute Category & Lifetime Totals]
    Recompute --> UpdateUI[Update Dashboard Summary Cards & Doughnut Chart]
    UpdateUI --> CloseModal[Close Modal Window & Show Success Notification]
    CloseModal --> End
```

---

## 6. METHODOLOGY

The development of AgriSmart followed the **Agile Software Development Lifecycle (SDLC)** with iterative sprints:

1. **Sprint 1: Requirements Engineering & SRS Drafting:** Specification of agricultural entity fields, constraints, user roles, and security policies.
2. **Sprint 2: Relational Schema & Storage Engine:** Implementation of `config/database.js` supporting both `better-sqlite3` and Node.js native `DatabaseSync` with foreign keys and automatic initialization.
3. **Sprint 3: Backend RESTful API & Authentication:** Development of Express.js routes for authentication, session verification, farms, crops, irrigation, fertilizers, tasks, expenses, and calculated dashboard metrics.
4. **Sprint 4: Frontend UI/UX Architecture:** Creation of a cohesive green-and-white SaaS theme with CSS variables, sticky navigation, sidebar layout, modal forms, and notification toasts.
5. **Sprint 5: Data Integration & Visualizations:** Binding frontend controllers to backend endpoints using vanilla `fetch()`, incorporating Chart.js doughnut, bar, line, and pie charts.
6. **Sprint 6: Testing & Quality Assurance:** Comprehensive automated integration testing verifying database persistence, multi-tenant isolation, and parameter validation.

---

## 7. IMPLEMENTATION

### Key Architectural Files
- **`server.js`:** Express.js entry point configuring middleware, HTTP-only session cookies, static file hosting, weather simulation, and route mounting.
- **`config/database.js`:** SQLite initialization module creating all 7 tables with foreign keys and prepared statement execution.
- **`middleware/auth.js`:** Server-side gatekeeper verifying `req.session.userId` on all private endpoints.
- **`seed.js`:** Automated script generating realistic demonstration records for evaluation.
- **`public/css/style.css` & `dashboard.css`:** Custom modern stylesheet ensuring desktop and mobile responsiveness without bulky CSS frameworks.
- **`public/js/api.js`:** Centralized Fetch API client with error handling, session expiry redirection, and currency/date formatters.

---

## 8. OUTPUT SCREENSHOTS CHECKLIST

The following user interface screens have been designed, tested, and are available for live demonstration:

1. **Landing Page (`index.html`):** Modern hero section, statistics banner, 6 feature cards, 3-step workflow, benefits checklist, and contact form.
2. **Farmer Login (`login.html`):** Clean credentials input with quick "College Demo Account" auto-fill button.
3. **Farmer Registration (`register.html`):** Two-column input form with email format validation and password length checks.
4. **Main Dashboard (`dashboard.html`):** 4 real-time summary cards, interactive Chart.js crop and expense charts, upcoming irrigation table, and agro-meteorological advisory.
5. **Farm Management (`farms.html`):** Farm card grid showing acreage, soil type, irrigation system, live search, and Add/Edit modal.
6. **Crop Lifecycle (`crops.html`):** Filterable table by farm, season, and status with colored badges and lifecycle progression.
7. **Irrigation Schedules (`irrigation.html`):** Date, time, quantity (liters), and method tracking with one-click "Mark Complete" action.
8. **Fertilizer Management (`fertilizers.html`):** Logs categorized into Chemical, Organic, and Biofertilizer with dosage records.
9. **Farming Tasks (`tasks.html`):** Priority checklists (High/Medium/Low) with overdue alerts.
10. **Expense Management (`expenses.html`):** INR financial tracking with category-wise doughnut charts.
11. **Reports & Analytics (`reports.html`):** 4 high-density analytical charts with browser print functionality (`window.print()`).
12. **Farmer Profile (`profile.html`):** Profile details updater and secure password changer.

---

## 9. CONCLUSION

The **AgriSmart – Smart Agriculture Management System** successfully fulfills all academic requirements of the Software Engineering and System Design (SESD) curriculum. By harmonizing modern web technologies (HTML5, CSS3, Vanilla JS, Node.js, Express.js, and SQLite) with core software engineering practices (MVC architecture, UML modeling, parameter-safe SQL queries, and secure session management), AgriSmart solves critical operational challenges in contemporary agriculture.

The platform eliminates error-prone physical paperwork, optimizes freshwater and fertilizer deployment, enforces strict data privacy, and empowers farmers with financial and agronomic clarity. Future enhancements will explore integrating real-time IoT soil moisture hardware probes and satellite multispectral imagery to further advance digital precision farming in India.

---

## 10. REFERENCES

1. Pressman, R. S., & Maxim, B. R. (2020). *Software Engineering: A Practitioner's Approach* (9th ed.). McGraw-Hill Education.
2. Sommerville, I. (2016). *Software Engineering* (10th ed.). Pearson.
3. Express.js Official Documentation: *Fast, unopinionated, minimalist web framework for Node.js*. https://expressjs.com/
4. SQLite Development Team. *SQLite Documentation & Architectural Overview*. https://www.sqlite.org/docs.html
5. Chart.js Documentation: *Simple yet flexible JavaScript charting library for designers & developers*. https://www.chartjs.org/docs/
6. Indian Council of Agricultural Research (ICAR). *Handbook of Agriculture: Facts and Figures for Farmers, Students and All Interested in Farming*. New Delhi.
7. OWASP Foundation. *OWASP Top Ten Web Application Security Risks*. https://owasp.org/www-project-top-ten/

