# NeoConvert – All-in-One PDF Toolkit

## 📌 Overview
**NeoConvert** is a full-stack PDF toolkit with 23 tools to convert, edit, organize, secure and optimize PDF files. Users sign in, pick a tool, and download the result. All file processing happens in the browser, so documents are never uploaded to the server.

## 🛠️ Features
- 🔄 **PDF Conversion** - Word, PowerPoint, Excel and JPG to PDF, and PDF back to Word, PowerPoint, Excel and JPG.
- 🧩 **Merge, Split and Organize** - Combine several PDFs into one, or split a PDF by page ranges, chosen pages or every N pages. Reorder pages from several PDFs by dragging thumbnails, then rotate or delete them.
- ✏️ **Edit PDF** - Add text, drawings, highlights, white-out and images to any page.
- 📐 **Page Tools** - Rotate and crop pages, and add page numbers in 6 positions and 4 formats.
- 🔒 **Protect and Unlock** - Add a password with AES-256 encryption and choose whether printing and copying are allowed. Remove the password from a PDF when you know it.
- 💧 **Watermarks** - Add text or an image in one of 9 positions or tiled across the page, at one of 4 angles and any opacity. Text in any language works, including Sinhala.
- ⬛ **Redact** - Find words or draw boxes over what to hide. Redacted pages are flattened, so the hidden text is removed from the file, not just covered.
- 🗜️ **Compress** - Three levels that shrink the images inside a PDF. If the file can't get smaller, you get the original back.
- 🩹 **Repair** - Rebuilds damaged PDFs. If the file structure is too broken, it saves each readable page as an image instead.
- 🔍 **OCR** - Makes scanned PDFs searchable and selectable in 13 languages. Pages that already have text are left as they are.
- 📷 **Scan to PDF** - Take photos with the camera or upload them, clean them up with a document filter, and save them as a PDF with A4 pages or pages the size of each photo.
- 🔐 **Secure Login** - Every tool needs an account. Passwords are hashed with scrypt, and sessions use a 7-day HTTP-only cookie.

The first OCR run downloads the Tesseract engine and language data, so it needs an internet connection. Later runs use the browser's cache.

## 🏗️ Tech Stack
- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- **Backend:** NestJS 12, TypeScript
- **Database:** SQLite (built into Node.js as `node:sqlite`)
- **PDF processing:** pdf-lib, @cantoo/pdf-lib (encryption), PDF.js, jsPDF
- **Office files:** mammoth, docx, pptxgenjs, pptx-preview, read-excel-file, write-excel-file
- **OCR:** Tesseract.js
- **Authentication:** scrypt password hashing, HTTP-only session cookies
- **Testing:** Vitest, Supertest

## 🚀 Installation
Prerequisites: **Node.js 22.13+** (needed for the built-in SQLite database). No database server or Docker is required.

```sh
# Clone the repository
git clone https://github.com/NipunSachintha-NS/NEO.git
cd NEO
npm run install:all                   # installs the frontend and the backend
```

### 1. Backend (NestJS)
```sh
npm run dev:backend                   # http://localhost:4000/api
```
Accounts are saved in `backend/data/neo.db`, which is created on first start.

### 2. Frontend (Next.js)
In a second terminal, from the repository folder:
```sh
npm run dev:frontend                  # http://localhost:3000
```
Open http://localhost:3000, create an account, and pick a tool. Both servers must be running, because login goes through the backend.

### Settings (optional)
The defaults work for local development. To change them, set these environment variables:

| Variable | App | Default | Purpose |
|----------|-----|---------|---------|
| `PORT` | backend | `4000` | Port the backend listens on |
| `FRONTEND_URL` | backend | `http://localhost:3000` | Frontend address allowed by CORS |
| `DATABASE_PATH` | backend | `data/neo.db` | SQLite file for accounts |
| `BACKEND_URL` | frontend | `http://localhost:4000/api` | Where the frontend sends `/api` requests |

The backend reads them from the environment only. The frontend also reads `frontend/.env.local`.

## 🧪 Tests
```sh
cd backend
npm test                              # unit tests
npm run test:e2e                      # API tests, including signup and login
cd ../frontend
npm run lint
```

## 🚢 Production Build
```sh
npm run build:backend
npm run build:frontend                # set BACKEND_URL first if the backend isn't on localhost:4000
npm run start:prod --prefix backend
npm start --prefix frontend           # http://localhost:3000
```
Set `NODE_ENV=production` for the backend when the site is served over HTTPS. The session cookie is then sent over HTTPS only.

## 📁 Project Structure
```
NEO/
├── frontend/              Next.js app
│   └── src/
│       ├── app/           one folder per page (merge-pdf, split-pdf, ...)
│       ├── components/    tool pages and shared UI
│       ├── lib/           PDF helpers, API and login helpers
│       └── proxy.ts       sends logged-out visitors to /login
├── backend/               NestJS API
│   ├── src/auth/          signup, login, logout and sessions
│   └── test/              API tests
└── package.json           scripts that run both apps
```

## 🗺️ Coming Next
Document utilities, cloud storage (Google Drive, Dropbox and OneDrive), and e-sign forms with approval workflows.

## Thank you for visiting the repository! Feel free to explore and share feedback 🌟
