# Expert Seeding and Authentication Guide

## Overview

The Smart Agriculture API includes comprehensive expert management with seeding capabilities and authentication support.

## 1. Seeding Experts

### Endpoint: POST /api/experts/seed

Seeds the database with 8 pre-configured agriculture experts from the Mekong Delta region.

**Request:**
```bash
curl -X POST http://localhost:3001/api/experts/seed
```

**Response (200 OK):**
```json
{
  "success": true,
  "count": 8,
  "experts": [
    {
      "id": "uuid",
      "name": "Nguyễn Văn An",
      "email": "nguyenvanan@expert.vn",
      "phone": "090xxxxxxx",
      "specialty": "Xâm nhập mặn",
      "bio": "Chuyên gia hàng đầu về xâm nhập mặn tại ĐBSCL",
      "experienceYears": 15,
      "location": "An Giang",
      "pricePerSession": 150000,
      "ratingAvg": "4.8",
      "totalReviews": 45,
      "totalConsultations": 120,
      "isActive": true
    },
    // ... 7 more experts
  ]
}
```

### Features:
- **Idempotent**: Can be called multiple times without creating duplicates (checks by email)
- **Random phone numbers**: Generates unique phone numbers in format 090xxxxxxx
- **8 Pre-configured experts**:
  1. **Nguyễn Văn An** - Xâm nhập mặn (Salinity), An Giang, 15 years, ₫150,000/session, ⭐4.8
  2. **Trần Thị Bình** - Sâu bệnh lúa (Rice pests), Cần Thơ, 12 years, ₫120,000/session, ⭐4.7
  3. **Lê Minh Cường** - Dinh dưỡng đất (Soil nutrition), Đồng Tháp, 10 years, ₫100,000/session, ⭐4.6
  4. **Phạm Thị Dung** - Thủy lợi (Irrigation), Kiên Giang, 18 years, ₫180,000/session, ⭐4.9
  5. **Võ Văn Em** - Lúa-Tôm (Rice-shrimp), Sóc Trăng, 8 years, ₫90,000/session, ⭐4.5
  6. **Hoàng Thị Phượng** - Cây ăn trái (Fruit crops), Long An, 14 years, ₫130,000/session, ⭐4.7
  7. **Đặng Văn Giang** - Thủy lợi & Mặn (Irrigation & Salinity), Bến Tre, 20 years, ₫200,000/session, ⭐4.9
  8. **Bùi Thị Hoa** - Bệnh cây (Plant diseases), Tiền Giang, 11 years, ₫110,000/session, ⭐4.6

---

## 2. Expert Authentication

Experts can authenticate and access protected routes using Better Auth. The system provides both user authentication and expert profile management.

### 2.1 Expert Sign Up (Create Account)

**Endpoint:** `POST /api/expert-auth/sign-up`

Creates a user account for an expert who is already registered in the system. This endpoint validates that the expert exists before creating the account.

**Request:**
```json
{
  "email": "nguyenvanan@expert.vn",
  "password": "SecurePassword123!",
  "name": "Nguyễn Văn An"
}
```

**Response (200 OK):**
```json
{
  "token": "session-token",
  "user": {
    "id": "user-uuid",
    "email": "nguyenvanan@expert.vn",
    "name": "Nguyễn Văn An",
    "emailVerified": false,
    "image": null,
    "createdAt": "2026-02-19T...",
    "updatedAt": "2026-02-19T..."
  }
}
```

**Error (400):**
```json
{
  "error": "Expert not found. Please contact administrator to register as an expert."
}
```

### 2.2 Expert Sign In (Login)

**Endpoint:** `POST /api/expert-auth/sign-in`

Authenticates an expert with email and password.

**Request:**
```json
{
  "email": "nguyenvanan@expert.vn",
  "password": "SecurePassword123!"
}
```

**Response (200 OK):**
```json
{
  "token": "session-token",
  "user": {
    "id": "user-uuid",
    "email": "nguyenvanan@expert.vn",
    "name": "Nguyễn Văn An",
    "emailVerified": false,
    "image": null,
    "createdAt": "2026-02-19T...",
    "updatedAt": "2026-02-19T..."
  }
}
```

**Error (401):**
```json
{
  "error": "Invalid email or password"
}
```

### 2.3 Get Current Expert User Profile

**Endpoint:** `GET /api/expert-auth/me`

Returns the current authenticated expert's user profile and expert details.

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200 OK):**
```json
{
  "user": {
    "id": "user-uuid",
    "email": "nguyenvanan@expert.vn",
    "name": "Nguyễn Văn An",
    "emailVerified": false,
    "image": null,
    "createdAt": "2026-02-19T...",
    "updatedAt": "2026-02-19T..."
  },
  "expert": {
    "id": "expert-uuid",
    "name": "Nguyễn Văn An",
    "email": "nguyenvanan@expert.vn",
    "phone": "090xxxxxxx",
    "specialty": "Xâm nhập mặn",
    "bio": "Chuyên gia hàng đầu về xâm nhập mặn tại ĐBSCL",
    "experienceYears": 15,
    "location": "An Giang",
    "pricePerSession": 150000,
    "ratingAvg": "4.8",
    "totalReviews": 45,
    "totalConsultations": 120,
    "isActive": true
  }
}
```

**Error (401):**
```json
{
  "error": "Unauthorized"
}
```

---

## 3. Usage Flow

### Step 1: Seed Experts
```bash
curl -X POST http://localhost:3001/api/experts/seed
```

### Step 2: Expert Signs Up
```bash
curl -X POST http://localhost:3001/api/expert-auth/sign-up \
  -H "Content-Type: application/json" \
  -d '{
    "email": "nguyenvanan@expert.vn",
    "password": "SecurePassword123!",
    "name": "Nguyễn Văn An"
  }'
```

### Step 3: Expert Signs In
```bash
curl -X POST http://localhost:3001/api/expert-auth/sign-in \
  -H "Content-Type: application/json" \
  -d '{
    "email": "nguyenvanan@expert.vn",
    "password": "SecurePassword123!"
  }'
```

Response includes a `token`. Use this for authenticated requests.

### Step 4: Access Protected Routes
```bash
curl -X GET http://localhost:3001/api/expert-auth/me \
  -H "Authorization: Bearer <token>"
```

---

## 4. Authentication Notes

- **Better Auth Integration**: Uses the framework's Better Auth system for secure session management
- **Password Hashing**: Passwords are automatically hashed and salted by Better Auth
- **Session Management**: Tokens are managed by the framework's auth system
- **Email-based**: Experts sign up/in using their registered email address
- **Protected Routes**: Use `app.requireAuth()` to protect endpoints that need authentication

---

## 5. Related Endpoints

### Expert Management (No Auth Required)
- `GET /api/experts` - List all active experts (with optional specialty filter)
- `GET /api/experts/:id` - Get expert details
- `POST /api/experts` - Create new expert
- `POST /api/experts/login` - Simple email-based login (MVP, no password)
- `GET /api/experts/:id/dashboard` - Expert dashboard statistics
- `GET /api/experts/:id/contact-requests` - Get contact requests for expert

### Standard Auth Endpoints (Better Auth)
- `POST /api/auth/sign-up/email` - Standard user sign up
- `POST /api/auth/sign-in/email` - Standard user sign in
- `POST /api/auth/sign-out` - Sign out
- `GET /api/auth/get-session` - Get current session
- `POST /api/auth/change-password` - Change password
- `POST /api/auth/delete-user` - Delete account

---

## 6. Database Schema

### Experts Table
```
id (UUID) - Primary key
name (TEXT) - Expert name
email (TEXT) - Email address (unique)
phone (TEXT) - Phone number
specialty (TEXT) - Area of expertise
bio (TEXT) - Biography
experience_years (INTEGER) - Years of experience
location (TEXT) - Location/province
price_per_session (INTEGER) - Price in VND
rating_avg (DECIMAL) - Average rating
total_reviews (INTEGER) - Total number of reviews
total_consultations (INTEGER) - Total consultations completed
is_active (BOOLEAN) - Active status
```

### Users Table (Better Auth)
Automatically managed by Better Auth
```
id (TEXT) - User ID
email (TEXT) - Email address
name (TEXT) - Display name
emailVerified (BOOLEAN)
image (TEXT) - Profile image URL
createdAt (TIMESTAMP)
updatedAt (TIMESTAMP)
```

---

## 7. Important Notes

- The `/api/experts/seed` endpoint is public and can be called anytime
- Expert accounts must exist in the `experts` table before experts can sign up
- The `POST /api/experts/login` endpoint is a simple email-only login (MVP)
- The `/api/expert-auth/*` endpoints provide full authentication with passwords
- All timestamps are in ISO 8601 format with timezone information
- Duplicate expert emails are prevented by unique constraint
