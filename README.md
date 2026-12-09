# NovaCraft — 2D & 3D Home Design Studio

NovaCraft is a full-stack MERN web application for designing custom rooms in real-time 2D and 3D. Users can place and customize furniture, switch seamlessly between a scaled 2D floor planner and an interactive 3D room with Day/Night lighting, load starter templates, track live room budget and floor space metrics, export PNGs, and save or share designs.

## Features

- **Synced 2D & 3D Studio (Single Source of Truth):** Powered by Zustand (`useRoomStore.js`) in real-world meters with 30-state Undo/Redo history and automatic wall boundary clamping.
- **2D Floor Planner (`react-konva`):** Scaled meter grid (`1m = 90px`), dimension labels, architectural top-down furniture silhouettes, drag-and-drop, `0.1m` snap-to-grid, and rotation handles.
- **3D Interactive Room (`@react-three/fiber` & `@react-three/drei`):** Modular procedural 3D furniture (no external `.glb` files needed), 2 cutaway walls (with 4-wall toggle), soft shadows, OrbitControls, and Day/Night lighting (warm point lights inside placed floor lamps).
- **Live HUD & Inspector:** Real-time total cost and floor space used %, plus a Right Inspector Panel for color swatches/hex, `0°–360°` + `90°` rotation, X/Z positioning, duplicate, and delete.
- **Guest Mode & Cloud Sync:** Design immediately without logging in (with built-in fallback catalog & templates if MongoDB is offline). Sign in with JWT auth to save designs to MongoDB and generate read-only `/share/:id` links.

---

## Project Structure

```
novacraft/
├── client/          # React (Vite) + Tailwind CSS + Konva + Three.js
├── server/          # Node.js + Express + MongoDB (Mongoose) + JWT
└── README.md
```

---

## Setup & Running Locally

### 1. Prerequisites
- Node.js `v18+`
- MongoDB running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI

### 2. Backend Setup (`server/`)
```bash
cd server
cp .env.example .env   # Edit MONGO_URI & JWT_SECRET if needed
npm install
npm run seed           # Populates 13 catalog items & 3 starter templates
npm run dev            # Starts Express API on http://localhost:5000
```

### 3. Frontend Setup (`client/`)
```bash
cd client
cp .env.example .env   # Defaults to VITE_API_URL=http://localhost:5000/api
npm install
npm run dev            # Starts Vite dev server on http://localhost:5173
```

---

## API Endpoints

- `POST /api/auth/register` — Register a new user
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/me` — Get current authenticated user
- `GET /api/catalog` — Fetch all furniture catalog items
- `GET /api/templates` — Fetch pre-seeded starter room templates
- `GET /api/designs` — Fetch logged-in user's saved designs
- `POST /api/designs` — Save a new design
- `PUT /api/designs/:id` — Update an existing design
- `DELETE /api/designs/:id` — Delete a design
- `GET /api/designs/public/:id` — Fetch a public read-only shared design
