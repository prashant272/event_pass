# QR Pass Scanning & Guest Management System

A full-stack MERN (MongoDB, Express.js, React.js, Node.js) application for event guest registration and pass management using a **Single Common QR Code** architecture.

## Key Features

- **Single Common QR Code**: One permanent QR code pointing to `/register` for all physical guest passes, downloadable as PNG or printable PDF.
- **Public Guest Registration & OTP Verification**: Mobile-first registration form with automatic duplicate/returning-guest detection and OTP verification before displaying personal pass details.
- **Digital Guest Pass**: Displays Guest ID, masked mobile, event details, assigned table number, hall/section, seating notes, and custom fields.
- **Admin Dashboard**: Real-time statistics, 7-day registration chart, guest management (add, edit, delete, search, Excel/CSV import & export), table capacity management, event management, scan history, and custom fields builder.

## Setup Instructions

### 1. Backend
```bash
cd backend
cp .env.example .env
# Update MONGODB_URI in .env if needed
npm install
npm run seed
npm run dev
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Default Admin Credentials (Seeded)
- **Super Admin**: `admin@eventpass.com` / `Admin@123`
- **Staff**: `staff@eventpass.com` / `Staff@123`
