# Smart Grocery List & Inventory Manager

A full-stack (MERN) web application that tracks pantry inventory, predicts restocks based on minimum stock levels, auto-generates grocery lists from recipe ingredients, scans simulated receipts/barcodes, monitors food exipires using color-coded heat map badges, and provides offline support as a responsive Progressive Web App (PWA).

---

## 1️⃣ PROJECT EXPLANATION

### Simple Explanation
Imagine a smart assistant for your kitchen. When you buy groceries, you scan your receipt or barcode, and it logs them into your digital pantry. As you cook or consume food, you update the stock. If your milk is running low or your bananas are about to spoil, the app automatically alerts you on a dashboard and suggests adding them to a shared family shopping list. When you go shopping, your list is neatly grouped by store aisles to save you time.

### Technical Explanation
The **Smart Grocery List & Inventory Manager** is a multi-tenant, responsive web application engineered to optimize supply chains within households, cloud kitchens, and small shops. 
It features:
- **JWT-secured REST API** for multi-member household synchronization.
- **Relational document schema** with MongoDB/Mongoose mapping users, households, catalog items, and per-lot inventory expiries.
- **Suggestions Engine** that runs real-time queries comparing consolidated stock against safety limits, alongside an upcoming-expiry checker.
- **Mock OCR Receipt Parser** mapping uploaded images to item creation, price history logging, and batch lot entry.
- **PWA Capabilities** with a background Service Worker caching static assets, providing instant layouts rendering and offline resilience.

### Core Workflow
```
[User Login/Register] 
      │
      ▼
[Create/Select Household] ──► (Roommate Syncs Live)
      │
      ▼
[Add Catalog Items / Scan Barcode / Import Receipt] ──► (Generates Lots & Price Logs)
      │
      ▼
[Track Pantry Inventory & Consume Batches]
      │
      ▼
[Suggestions Engine Auto-triggers Alerts] ──► (Expiries warnings & Low stock detections)
      │
      ▼
[Auto-populate/Quick Add to Shopping List] ──► (Grouped by Store Aisles)
      │
      ▼
[Cook Recipes] ──► (Bulk-push recipe ingredients to Shopping List)
```

---

## 2️⃣ TECH STACK OPTIONS

### Option A: Easy (Frontend + LocalStorage)
- **Tech**: HTML, Vanilla JS, CSS, LocalStorage.
- **Pros**: Zero backend setup.
- **Cons**: No live syncing, no multi-user sharing, data resets if browser cache is cleared.

### Option B: Intermediate (MERN Stack - Recommended)
- **Tech**: React.js (Vite), Node.js, Express.js, MongoDB, Mongoose, Tailwind CSS, JWT.
- **Pros**: Real-time database storage, multi-user household syncing, protected APIs, rich statistics charts, and custom suggestions engine.
- **Cons**: Requires running database and backend servers locally.

### Option C: Advanced (Microservices + PostgreSQL + Redis)
- **Tech**: Next.js (TypeScript), NestJS, Prisma, PostgreSQL, Redis, BullMQ, FastAPI (OCR python service), Docker.
- **Pros**: Highly scalable, enterprise-grade, real background cron processes via BullMQ.
- **Cons**: Extreme deployment complexity, high server cost, steep learning curve.

**Selected Stack**: **Option B (MERN Stack)** is the optimal balance for students. It provides deep industry relevance (MERN is widely sought-after) while avoiding excessive cloud infrastructure overhead.

---

## 3️⃣ PROJECT ARCHITECTURE

### API Flow
1. **Authentication Flow**: User registers/logins ──► Server returns signed JWT ──► Frontend stores token in `localStorage` and embeds it in the `Authorization: Bearer <token>` header for subsequent requests.
2. **Inventory Logging**: User posts a lot ──► Server verifies user belongs to household ──► Creates `InventoryLot` and logs price in `PriceHistory` collection.
3. **Suggestions Check**: User visits dashboard ──► Frontend queries suggestions API ──► Backend aggregates stock counts across all lots for each item ──► Returns items where `consolidatedStock < minStockLevel` and lots where `expiryAt < Date.now() + 3 days`.

### Database Schema Entity Relationship (ER) Model
```
  ┌──────────────┐          ┌───────────────────┐
  │     User     │◄─────────┤  Household Member │
  └──────────────┘          └─────────┬─────────┘
                                      │
                                      ▼
                            ┌───────────────────┐
                            │     Household     │
                            └────┬──────────┬───┘
                                 │          │
         ┌───────────────────────┘          └────────────────────────┐
         ▼                                                           ▼
┌──────────────────┐                                       ┌──────────────────┐
│       Item       │◄────────┐                             │   Grocery List   │
└────────┬─────────┘         │                             └────────┬─────────┘
         │                   │                                      │
         ├───────────────────┼───────────┐                          ▼
         ▼                   ▼           ▼                 ┌──────────────────┐
┌──────────────────┐ ┌──────────────┐┌──────────────┐      │   Grocery Entry  │
│   InventoryLot   │ │ PriceHistory ││    Recipe    │      └──────────────────┘
└──────────────────┘ └──────────────┘└──────┬───────┘
                                            │
                                            ▼
                                   ┌──────────────────┐
                                   │ RecipeIngredient │
                                   └──────────────────┘
```

---

## 4️⃣ FOLDER STRUCTURE

```
Smart-Grocery-Inventory-Manager/
├── client/                     # Frontend UI React App
│   ├── public/                 # Static assets, PWA manifest, and service worker
│   │   ├── manifest.json       # Configures installable app icons, colors, launch screen
│   │   └── sw.js               # Service worker for caching core layout files
│   ├── src/                    
│   │   ├── components/         # Shared React modules (Navbar, ProtectedRoute)
│   │   ├── pages/              # App screens (Login, Register, Dashboard, Pantry, List, Recipes, Ingest)
│   │   ├── services/           # API wrapper helper making fetch requests to backend
│   │   ├── App.jsx             # React Routes mapping
│   │   ├── index.css           # Global custom glassmorphism styles
│   │   └── main.jsx            # React root bootstrapper and Service Worker activator
│   ├── package.json            # Frontend script actions & dependencies (lucide, recharts)
│   └── vite.config.js          
├── server/                     # Backend Node/Express API Server
│   ├── config/                 
│   │   └── db.js               # Mongoose MongoDB connection handler
│   ├── controllers/            # Route business handlers (Auth, Inventory, List, Ingest, Recipes)
│   ├── middleware/             
│   │   └── auth.js             # JWT verifier & Household permissions checker
│   ├── models/                 # Mongoose schemas (User, Item, Lot, List, Price, Recipe)
│   ├── routes/                 # Express REST endpoint maps
│   ├── scripts/                
│   │   └── seed.js             # Seeding script to populate sample items, prices, recipes
│   ├── utils/                  
│   ├── .env                    # Secret environment file (local config)
│   ├── .env.example            # Environment configurations blueprint
│   ├── package.json            # Server package configurations & start scripts
│   └── server.js               # Express entrypoint, middlewares, and simulated background chron
└── README.md
```

---

## 5️⃣ INSTALLATION GUIDE

### Prerequisites
- Install [Node.js](https://nodejs.org/) (v16+)
- Install [MongoDB Community Server](https://www.mongodb.com/try/download/community) locally OR create a [MongoDB Atlas Cloud Database](https://www.mongodb.com/cloud/atlas).

### Step 1: Clone and Set Up environment variables
1. In `server/` directory, create a `.env` file from `.env.example`:
   ```bash
   PORT=3001
   MONGO_URI=mongodb://127.0.0.1:27017/smart-grocery-inventory
   JWT_SECRET=secretkey123_change_me_in_production
   ```

### Step 2: Install and Run Server
1. Navigate to the server folder and install packages:
   ```bash
   cd server
   npm install
   ```
2. Run database seed script to populate sample items:
   ```bash
   npm run seed
   ```
3. Start API dev server:
   ```bash
   npm run dev
   ```
   *The server runs at:* `http://localhost:3001`

### Step 3: Install and Run Client
1. Navigate to the client folder and install packages:
   ```bash
   cd ../client
   npm install
   ```
2. Start React app:
   ```bash
   npm run dev
   ```
   *The client dev server runs at:* `http://localhost:5173` (or check console url)

---

## 6️⃣ VIRTUAL SIMULATION WORKFLOW

Follow this sequence to simulate a live household inventory and grocery replenishment cycle:

1. **Onboarding**: Visit `http://localhost:5173/register` and create an account. The app automatically signs you up, logs you in, establishes a default household (e.g. `Course Student's Household`), and initializes a main shopping list.
2. **Review Initial Catalog**: Go to **Pantry** page. You will see items (e.g. Fresh Milk, Bananas, Bread, Rice) preloaded by the seed script.
3. **Verify Alert State**:
   - Check the **Dashboard**. Milk will show a "Low Stock" badge (threshold is 2L, current is 1L) and an "Expiry Warning" (expiring in 1 day).
   - Fresh Bananas will show a "Low Stock" alert and an "Expired" status indicator (expired 2 days ago).
4. **Log Custom Stock Batch**:
   - Go to **Pantry**.
   - Fill the "Add Stock Batch (Lot)" form: Select *Whole Wheat Bread*, enter `2` units, set an expiry date next week, write notes "Target purchase", enter price `3.50`.
   - Submit the form. Expand Bread lots and verify a new lot card appeared.
5. **Simulate Consumption**:
   - Locate *Fresh Milk 1L* active lot card.
   - Enter `0.5` in the consume box and click **Consume**. Note that the remaining stock drops, and the Dashboard updates automatically.
6. **Simulate Receipt OCR Import**:
   - Go to **Smart Ingest** page.
   - Set store name "Walmart", click **Simulate OCR Receipt Import**.
   - Verify that 3 items (Fresh Milk, Red Tomatoes, Chocolate Cookies) are parsed and added to your pantry, and price histories are saved.
7. **Simulate Barcode Lookup**:
   - On the **Smart Ingest** page, click the preset barcode button `890101`.
   - Verify it maps to "Amul Organic Milk 1L" with category Dairy. Enter quantity `3` and click **Log into Pantry**.
8. **Restock Low Stock items**:
   - On the **Dashboard**, view the "Low Stock Alerts" panel.
   - Click **Restock All** to automatically push missing inventory items directly to your **Shopping List**.
9. **Cook Recipe**:
   - Go to **Recipes** page. Click **Banana Pancakes** card to expand cooking instructions.
   - Click **Add Ingredients to List**.
   - Navigate to the **Shopping List** page. Verify ingredient requirements are added.
10. **Shopping List Check-off**:
    - Toggle **Group by Aisle** to see items separated by "Dairy & Eggs", "Produce", etc.
    - Check off items as you shop. Click **Clear Checked** to clean the view.

---

## 7️⃣ GITHUB UPLOAD STEPS

Follow these steps to upload this project to your GitHub profile as proof of work:

1. **Initialize Git Repository**:
   Navigate to the root directory `Smart-Grocery-Inventory-Manager/` and initialize:
   ```bash
   git init
   ```
2. **Add Files**:
   Create your `.gitignore` first, then stage files:
   ```bash
   git add .
   ```
3. **Commit Code**:
   Write a meaningful commit message:
   ```bash
   git commit -m "feat: complete full-stack grocery list and inventory manager with mock ocr, barcode scanner, and pwa"
   ```
4. **Link Remote Repository**:
   Create a new public repository on GitHub named `smart-grocery-inventory-manager` (recommended description: "MERN Stack Smart grocery list and pantry inventory manager with OCR receipt scanning, barcode search stubs, and PWA offline layout cache."). Link it:
   ```bash
   git remote add origin https://github.com/YOUR_GITHUB_USERNAME/smart-grocery-inventory-manager.git
   git branch -M main
   ```
5. **Push Code**:
   ```bash
   git push -u origin main
   ```

*Important reminders:*
- Never commit `.env` containing database credentials. Ensure `.env` is ignored by your `.gitignore` and always distribute a `.env.example` file instead.

---

## 8️⃣ PROOF BUILDING STRATEGY (7-DAY GUIDE)

To build a professional git history, commit changes daily following this roadmap:
- **Day 1**: Scaffold client (Vite) and server (Express). Commit message: `chore: initial project scaffolding client and server`
- **Day 2**: Establish Mongoose models. Commit: `feat: define User, Household, Item, Lot, List, Recipe, Price schemas`
- **Day 3**: Setup authentication controllers, JWT middleware and routing. Commit: `feat: jwt auth implementation with default household setup`
- **Day 4**: Write CRUD operations for Pantry items catalog, Lot logs, and Consumption. Commit: `feat: inventory routes with stock consumption handlers`
- **Day 5**: Implement Shopping list checklists, aisle grouping, and suggestion services. Commit: `feat: suggestions engine and aisle grouping list logic`
- **Day 6**: Add mock Receipt OCR uploading and barcode scanners. Commit: `feat: receipt ocr upload and barcode lookup api`
- **Day 7**: Design CSS glassmorphism, Recharts visualization on Dashboard, and register PWA service worker. Commit: `docs: complete README and add PWA manifest support`

---

## 9️⃣ INTERVIEW PREPARATION (Q&A)

### Q1: Explain your project.
- **HR Explanation**: This is a full-stack MERN dashboard application that helps households avoid grocery waste, coordinate shopping lists together, track product prices, and automatically alert them if items are expiring or running low. It serves as a modern utility tool for families, hostels, and cloud kitchens.
- **Technical Explanation**: The application follows a MERN architecture. The client is a React Single Page Application (SPA) styled with Tailwind CSS and Recharts. The backend is an Express Node API connected to MongoDB. It uses JWT to handle user access. Key logic includes a MongoDB aggregation suggestions engine checking item safety levels across lots, a multipart receipt uploader parsing mock OCR streams, and a service worker to cache static shell assets.

### Q2: Why did you model inventory with lots (batches) instead of simple quantities?
- **Answer**: modeling inventory with lots (`InventoryLot`) is a standard warehouse/supply-chain practice. If we store a simple quantity integer on the item (e.g. `milk: 3L`), we cannot track individual expiry dates or price variations. By separating stock into Lots, we can specify that 1L of milk expires tomorrow and 2L expires next week, enabling precise food-waste warning triggers.

### Q3: How does the Suggestions Engine calculate restock requirements?
- **Answer**: The suggestions engine queries all catalog items in a household. For each item, it pulls related active lots, computes `totalRemaining = sum(lot.qty - lot.consumedQty)`, and checks if `totalRemaining < minStockLevel`. If true, it flags the item as low-stock and suggests a restock quantity of `minStockLevel - totalRemaining`.

### Q4: How is PWA offline capabilities implemented?
- **Answer**: We registered a service worker (`sw.js`) in the React entrypoint. The service worker listens to the `fetch` event, serving as a proxy. When the client is online, it routes calls to the web and caches the results. When the network is cut, it intercepts file requests and serves them from the local cache storage, enabling the user to view the app shell offline.

### Q5: How do you prevent users from reading other households' lists?
- **Answer**: We created a custom middleware `verifyHousehold` that intercepts protected routes. It reads the requested `householdId` from parameters or request body, queries the Household document, and verifies if the authenticated user's ID (`req.user._id`) is present in the `members` array. If not, it rejects the request with a `403 Forbidden` status.

### Q6: What does the mock receipt OCR endpoint accomplish?
- **Answer**: It simulates uploading grocery receipts. When an image is posted via Multer, the controller mocks an OCR response containing purchased item names, categories, quantities, price tags, and estimated expiries. It then loops through them, creating or linking catalog items, logs the stock lots, and records entries in the `PriceHistory` collection.

### Q7: Why use Vite instead of Create React App (CRA)?
- **Answer**: Create React App is deprecated. Vite uses native ES modules during development, which speeds up code compiling and hot module replacement (HMR). It also yields optimized production bundles via Rollup.

### Q8: What database indices did you implement and why?
- **Answer**: In the `Item` model, we implemented a compound index on `{ household: 1, name: 1 }` with a `unique: true` constraint. This prevents duplicate items (e.g. creating two different "Milk" catalog items) within the same household, while allowing separate households to have their own individual "Milk" items.

### Q9: How would you scale the simulated background alerts job?
- **Answer**: Currently, we run a local `setInterval` background worker within the Express process. For large-scale production, this blocks the main thread. To scale, we would offload this to a separate worker service using Redis and BullMQ, scheduling cron jobs to queue notification tasks.

### Q10: How does the "Group by Aisle" feature work?
- **Answer**: Each catalog item has a `preferredAisle` string. On the Shopping List page, when the user toggles "Group by Aisle", the React component iterates through shopping list entries, groups them by their item's preferred aisle (defaulting to "General" if not linked to a catalog item), and renders separate list sections.
