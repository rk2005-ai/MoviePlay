# HDPlay 4u — Full-Stack System Design & Implementation Plan
## Agent Instructions for Google Antigravity

> **Project:** HDPlay 4u  
> **Goal:** Build a polished, responsive movie and web-series discovery/catalog platform using a free-tier-friendly full-stack architecture.  
> **Primary stack:** React + Vite + Tailwind CSS, Node.js + Express, MongoDB + Mongoose.  
> **Cost target:** ₹0 for development and initial deployment, provided all usage stays within the providers' free-tier limits.  
> **Important:** This is a legal media catalog and trailer/demo platform. Do not scrape, host, embed, or distribute copyrighted full-length movies without authorization.

---

# 1. Instructions to the Antigravity Agent

Act as a senior full-stack engineer and implement this project in the existing workspace.

## Working rules

1. First inspect the current workspace and identify any existing React/Vite application, components, styles, catalog data, and configuration.
2. **Preserve existing working features and data.** Do not replace the current application with a generic template.
3. If a project already exists, adapt it incrementally. Do not recreate files unnecessarily.
4. Before changing a file, inspect its current contents and understand its role.
5. Implement features in small, testable phases.
6. Use JavaScript and JSX, not TypeScript, unless the existing project already uses TypeScript.
7. Use Tailwind CSS if already configured. If it is not configured, install and configure a version compatible with the current Vite project.
8. Use reusable components, clean naming, readable code, and centralized API configuration.
9. Do not hardcode secrets, database credentials, JWT secrets, or Cloudinary secrets.
10. Provide `.env.example` files, but never commit real `.env` files.
11. Do not claim a feature is complete until it has been implemented and tested.
12. Run the available build, lint, and test commands after each major phase. Fix errors before continuing.
13. Use exact commands suitable for Windows PowerShell when documenting local setup.
14. If a required credential is missing, implement the integration using environment variables and document how to configure it. Do not invent credentials.
15. Keep the app usable when optional services such as Cloudinary are not configured. Provide a safe fallback for local development.
16. Do not add paid infrastructure as a requirement.
17. Do not implement scraping or unauthorized video downloads. Use authorized metadata, user-provided catalog data, official trailers, and licensed/public-domain demo videos.

## Expected delivery

- Complete frontend and backend source code.
- MongoDB/Mongoose models and indexes.
- REST API with validation and error handling.
- Authentication and role-based authorization.
- Media catalog, search, filtering, pagination, watchlist, and watch history.
- Admin dashboard for media management and poster uploads.
- Responsive user interface.
- Seed script with sample/demo catalog data.
- `.env.example` files.
- README with setup, testing, and deployment instructions.
- Successful production build and a concise implementation report.

---

# 2. Product Overview

HDPlay 4u is a modern movie and web-series discovery platform. Users can browse a catalog, search and filter titles, view details, watch authorized trailers, maintain a watchlist, and resume supported demo playback. Admin users can manage catalog entries.

## Main user roles

### Visitor
- Browse the public catalog.
- Search and filter media.
- View movie/series detail pages.
- Watch available official trailers or authorized demo clips.
- Register or log in.

### Registered user
- All visitor features.
- Add and remove media from a personal watchlist.
- View watchlist.
- Save playback progress for supported videos.
- Continue watching from saved progress.
- View and update basic profile details.

### Admin
- All registered-user features.
- Access protected admin dashboard.
- Create, edit, and delete media records.
- Upload or update poster and backdrop images.
- Mark content as featured, latest, trending, or HD category.
- View basic catalog statistics.

---

# 3. Free-Tier Technology Stack

| Layer | Technology | Purpose | Cost target |
|---|---|---|---|
| Frontend | React + Vite | Single-page application | Free/open source |
| Styling | Tailwind CSS | Responsive UI | Free/open source |
| Routing | React Router | Client-side navigation | Free/open source |
| HTTP | Axios or Fetch | API communication | Free/open source |
| Backend | Node.js + Express | REST API | Free/open source |
| Database | MongoDB Atlas M0 | Cloud database | Free tier |
| ODM | Mongoose | Models and queries | Free/open source |
| Authentication | JWT + bcrypt | Authentication | Free/open source |
| Validation | Zod or Joi | Request validation | Free/open source |
| Security | Helmet, CORS, express-rate-limit | API protection | Free/open source |
| Image storage | Cloudinary | Poster/backdrop images | Free tier, quota-limited |
| Frontend hosting | Vercel Hobby or equivalent | Static frontend hosting | Free tier, subject to terms |
| Backend hosting | Render free web service or equivalent | Express API hosting | Free tier, subject to limits |
| Source control | Git + GitHub | Version control | Free tier |
| API testing | Postman or Thunder Client | API testing | Free tier |
| Trailer playback | YouTube iframe embed | Official trailers | No app video hosting cost |

**Free-tier caveat:** Provider limits, eligibility, and plan terms can change. Confirm current quotas before deployment. Free backend instances may sleep when idle, resulting in a slow first request. Do not promise always-on production performance on a free plan.

## Avoid in the initial MVP

- AWS S3 and AWS MediaConvert.
- CloudFront or paid CDN plans.
- Redis.
- Self-hosted full-length movie storage.
- Server-side video transcoding.
- 4K adaptive bitrate streaming infrastructure.
- Paid domain names or paid APIs.

These can be considered later if the project obtains a budget and the required media rights.

---

# 4. High-Level Architecture

```text
                       ┌──────────────────────────────┐
                       │       User's Browser         │
                       │       Desktop / Mobile       │
                       └──────────────┬───────────────┘
                                      │ HTTPS
                                      ▼
                       ┌──────────────────────────────┐
                       │     React + Vite Client      │
                       │       Tailwind CSS           │
                       │                              │
                       │ Home / Catalog / Search      │
                       │ Details / Watchlist          │
                       │ Auth / Admin Dashboard       │
                       └──────────────┬───────────────┘
                                      │ REST API + JSON
                                      ▼
                       ┌──────────────────────────────┐
                       │       Express API            │
                       │                              │
                       │ Auth & Authorization         │
                       │ Media Catalog & Search       │
                       │ Watchlist & History          │
                       │ Admin Media Management       │
                       │ Validation & Error Handling  │
                       └───────────┬───────────┬──────┘
                                   │           │
                         Mongoose  │           │ Image API
                                   ▼           ▼
                     ┌──────────────────┐  ┌─────────────────┐
                     │  MongoDB Atlas   │  │   Cloudinary    │
                     │                  │  │                 │
                     │ Users            │  │ Posters         │
                     │ Media            │  │ Backdrops       │
                     └──────────────────┘  └─────────────────┘

                 Authorized trailer/demo playback:
                    React video/embed component
                              │
                              ▼
                      YouTube / licensed source
```

## Architecture requirements

- The React client must never connect directly to MongoDB.
- All database access must happen through the Express API.
- The backend must validate all input and enforce authorization.
- Admin-only endpoints must verify both authentication and the admin role.
- Media image URLs may be stored in MongoDB after successful upload.
- Video URLs must be validated against supported/allowed providers or formats.
- Never trust a role sent by the browser. Read the role from the authenticated database user/token claims and enforce it server-side.

---

# 5. Database Design

Use Mongoose schemas with timestamps, validation, and appropriate indexes.

## 5.1 User collection

Suggested fields:

```js
{
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 80
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true
  },
  passwordHash: {
    type: String,
    required: true,
    select: false
  },
  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user"
  },
  watchlist: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "Media"
  }],
  watchHistory: [{
    mediaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Media",
      required: true
    },
    episodeIndex: {
      type: Number,
      default: 0,
      min: 0
    },
    progressSeconds: {
      type: Number,
      default: 0,
      min: 0
    },
    durationSeconds: {
      type: Number,
      default: 0,
      min: 0
    },
    completed: {
      type: Boolean,
      default: false
    },
    updatedAt: {
      type: Date,
      default: Date.now
    }
  }]
}
```

Use Mongoose `{ timestamps: true }` to maintain `createdAt` and `updatedAt`.

### User model requirements

- Normalize email to lowercase and trim whitespace.
- Enforce a unique email index.
- Never return `passwordHash` in API responses.
- Hash passwords using bcrypt with a reasonable work factor (10 or higher; benchmark in the deployment environment).
- Do not store plaintext passwords.
- Avoid duplicate watchlist entries.
- Validate progress values and media references.
- Consider moving watch history to its own collection if the data grows significantly.

## 5.2 Media collection

Suggested fields:

```js
{
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  slug: {
    type: String,
    unique: true,
    sparse: true
  },
  type: {
    type: String,
    enum: ["movie", "series"],
    required: true,
    index: true
  },
  year: {
    type: Number,
    min: 1888,
    max: 2200,
    index: true
  },
  runtime: String,
  cert: {
    type: String,
    enum: ["U", "UA 7+", "UA 13+", "UA 16+", "A", "NC16", "Other"]
  },
  rating: {
    type: Number,
    min: 0,
    max: 10,
    default: 0
  },
  industry: {
    type: String,
    enum: ["Hollywood", "Bollywood", "South", "Korean", "Other"],
    index: true
  },
  language: {
    type: String,
    index: true
  },
  platform: {
    type: String,
    index: true
  },
  category: {
    type: String,
    index: true
  },
  genres: [{
    type: String,
    trim: true
  }],
  isFeatured: {
    type: Boolean,
    default: false,
    index: true
  },
  isTrending: {
    type: Boolean,
    default: false,
    index: true
  },
  isHDCam: {
    type: Boolean,
    default: false,
    index: true
  },
  isLatest: {
    type: Boolean,
    default: false,
    index: true
  },
  cast: [{
    type: String,
    trim: true
  }],
  director: String,
  synopsis: {
    type: String,
    maxlength: 5000
  },
  posterUrl: String,
  backdropUrl: String,
  accentColor: String,
  trailers: [{
    label: String,
    provider: {
      type: String,
      enum: ["youtube", "direct"]
    },
    videoUrl: String,
    duration: String
  }],
  published: {
    type: Boolean,
    default: true,
    index: true
  }
}
```

Use `{ timestamps: true }`.

### Media model requirements

- Validate enum fields and numeric ranges.
- Use `published: true` for public catalog visibility.
- Only admins can create, update, publish, or delete media.
- Validate YouTube IDs/URLs and direct video URLs.
- Do not assume every catalog entry has a playable video.
- Keep ratings and metadata factual; do not fabricate review scores.
- Use a slug only if it is generated and kept unique.

## 5.3 Recommended indexes

Create indexes intentionally:

```js
userSchema.index({ email: 1 }, { unique: true });

mediaSchema.index({ title: "text", genres: "text", cast: "text" });
mediaSchema.index({ type: 1, published: 1, year: -1 });
mediaSchema.index({ industry: 1, language: 1 });
mediaSchema.index({ isFeatured: 1, published: 1 });
mediaSchema.index({ isLatest: 1, published: 1, createdAt: -1 });
```

MongoDB permits only one text index per collection. Build one combined text index with the desired fields. Test search behavior and weights using real catalog data. Do not create redundant indexes without measuring their value.

---

# 6. REST API Contract

Base path: `/api`

Return consistent JSON responses. Example success response:

```json
{
  "success": true,
  "message": "Request completed",
  "data": {}
}
```

Example error response:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": []
}
```

## 6.1 Authentication — `/api/auth`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a user |
| POST | `/api/auth/login` | Public | Authenticate a user |
| GET | `/api/auth/me` | Authenticated | Get current profile |
| POST | `/api/auth/logout` | Authenticated | Clear auth cookie / client session |
| PATCH | `/api/auth/me` | Authenticated | Update allowed profile fields |

Requirements:

- Validate name, email, and password.
- Enforce unique email.
- Hash password with bcrypt.
- Return a safe user object without password hash.
- Use generic login failure messages to reduce account enumeration.
- Implement rate limiting for login and registration.
- Prefer short-lived access tokens and secure HttpOnly cookies where the deployment configuration supports them.
- If using cookies across different frontend/backend sites, configure `SameSite=None; Secure`, exact CORS origin, and CSRF protection as appropriate. `SameSite=Strict` may prevent cross-site cookie use.
- Do not store long-lived sensitive tokens in localStorage.
- Document the selected auth strategy and cookie behavior.

## 6.2 Media catalog — `/api/media`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/media` | Public | List and filter media |
| GET | `/api/media/featured` | Public | Get featured media |
| GET | `/api/media/trending` | Public | Get trending media |
| GET | `/api/media/latest` | Public | Get latest media |
| GET | `/api/media/:id` | Public | Get media details |
| POST | `/api/media` | Admin | Create media |
| PUT | `/api/media/:id` | Admin | Update media |
| DELETE | `/api/media/:id` | Admin | Delete media |

Supported list query parameters:

```text
GET /api/media?type=movie
GET /api/media?industry=Hollywood
GET /api/media?language=Hindi
GET /api/media?platform=Prime
GET /api/media?genre=Action
GET /api/media?q=example
GET /api/media?year=2025
GET /api/media?page=1&limit=24
GET /api/media?sort=latest
```

Support combined filters. Validate all query parameters and impose a maximum page size (for example 48). Do not allow arbitrary MongoDB operators from query strings.

Suggested response:

```json
{
  "success": true,
  "data": {
    "items": [],
    "pagination": {
      "page": 1,
      "limit": 24,
      "totalItems": 0,
      "totalPages": 0
    }
  }
}
```

## 6.3 User features — `/api/user`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/user/watchlist` | Authenticated | Get user's watchlist |
| POST | `/api/user/watchlist/:mediaId` | Authenticated | Add media to watchlist |
| DELETE | `/api/user/watchlist/:mediaId` | Authenticated | Remove media from watchlist |
| GET | `/api/user/history` | Authenticated | Get watch history |
| POST | `/api/user/history` | Authenticated | Create/update progress |
| DELETE | `/api/user/history/:mediaId` | Authenticated | Remove history item |

Prefer separate add and remove endpoints over an ambiguous toggle endpoint. If a toggle endpoint is retained, document its exact behavior and make it idempotent where possible.

History request example:

```json
{
  "mediaId": "VALID_MEDIA_OBJECT_ID",
  "episodeIndex": 0,
  "progressSeconds": 125,
  "durationSeconds": 900
}
```

Validate that progress is non-negative and does not exceed the known duration by an unreasonable amount. Mark an item completed when playback reaches a defined completion threshold.

## 6.4 Health endpoint

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/health` | Public | API health status |

Return service status without exposing secrets or internal stack traces.

---

# 7. Frontend Application Design

## 7.1 Main pages

### Home page
- Responsive navigation bar.
- Featured hero section.
- Trending movies.
- Latest releases.
- Popular movies and series.
- Genre/category rows.
- Loading skeletons.
- Empty and error states.

### Browse/catalog page
- Movie and series tabs.
- Search box.
- Filter controls for industry, language, genre, year, and platform.
- Sort controls.
- Paginated results.
- Clear filters action.

### Media details page
- Backdrop image.
- Poster.
- Title, year, runtime, certificate, and rating.
- Genres and cast.
- Synopsis.
- Watchlist action.
- Trailer section.
- Related titles where available.

### Watchlist page
- Authenticated user's saved titles.
- Remove action.
- Empty state.
- Loading and error states.

### Continue watching page/section
- Display items with saved progress.
- Show progress bar.
- Resume supported playback from saved position.
- Do not show items that have been completed unless the product design intentionally includes them.

### Authentication UI
- Login form.
- Registration form.
- Form validation.
- Password visibility control.
- Error and success feedback.
- Accessible labels and keyboard navigation.

### Admin dashboard
- Admin-only route.
- Catalog summary.
- Media table/grid.
- Create/edit media form.
- Delete confirmation.
- Poster/backdrop upload.
- Featured/latest/trending controls.
- Validation feedback.

## 7.2 Reusable components

```text
components/
├── layout/
│   ├── Navbar.jsx
│   ├── Footer.jsx
│   └── PageLayout.jsx
├── media/
│   ├── HeroBanner.jsx
│   ├── PosterCard.jsx
│   ├── MediaRow.jsx
│   ├── MediaGrid.jsx
│   ├── MediaFilters.jsx
│   ├── MediaDetails.jsx
│   └── VideoPlayer.jsx
├── auth/
│   ├── LoginForm.jsx
│   ├── RegisterForm.jsx
│   └── ProtectedRoute.jsx
├── admin/
│   ├── AdminRoute.jsx
│   ├── MediaForm.jsx
│   ├── MediaTable.jsx
│   └── ImageUploader.jsx
└── common/
    ├── Loader.jsx
    ├── Skeleton.jsx
    ├── EmptyState.jsx
    ├── ErrorMessage.jsx
    ├── Modal.jsx
    └── ConfirmDialog.jsx
```

## 7.3 UI/UX direction

Create a premium cinematic streaming-catalog aesthetic:

- Dark charcoal/near-black background.
- Clear typography and strong contrast.
- Large cinematic hero image.
- Consistent poster aspect ratio.
- Responsive poster grids and horizontal content rows.
- Subtle hover/focus states.
- Smooth but restrained transitions.
- Clear loading, empty, error, and success states.
- Mobile-first navigation.
- Accessible controls and visible focus indicators.

Do not copy a specific streaming service's branding, logo, or proprietary interface. Create an original HDPlay 4u visual identity.

---

# 8. Video and Trailer Strategy

## MVP playback

Use official YouTube trailers and authorized demo videos.

- Store provider and video URL/ID in the Media record.
- Parse and validate YouTube IDs on the backend.
- Render the YouTube iframe using a trusted embed URL.
- Provide a fallback link to the official YouTube page if embedding is unavailable.
- Set an appropriate `title`, `allow`, and `referrerPolicy` on the iframe.
- Do not assume a `referrerPolicy` alone resolves every YouTube embed error.
- Handle unavailable, private, deleted, or embedding-disabled videos gracefully.

## Optional direct demo playback

For licensed or public-domain sample files, a native HTML video element may be used. If HLS playback is needed later, use `hls.js` where supported.

## Future production streaming (not part of free MVP)

Only after obtaining the necessary distribution rights and budget:

1. Upload authorized source video to object storage.
2. Transcode using FFmpeg or a managed transcoding service.
3. Generate HLS playlists and segments at multiple bitrates.
4. Store media assets in object storage.
5. Deliver through a CDN.
6. Protect content with signed URLs or another suitable access-control mechanism.
7. Monitor storage, egress, transcoding, and CDN costs.

Do not implement this paid infrastructure in the initial MVP.

---

# 9. Image Upload Strategy

Use Cloudinary's free tier for poster and backdrop uploads.

Requirements:

- Upload must be restricted to authenticated admins.
- Validate file type and size on the server.
- Allow only supported image formats such as JPEG, PNG, and WebP.
- Set a reasonable upload size limit.
- Use Cloudinary environment variables only on the server.
- Store the returned secure URL and public asset identifier in MongoDB.
- When replacing or deleting an image, remove the old asset only after the database update succeeds, or use a safe cleanup strategy.
- Do not expose Cloudinary API secret to the frontend.
- Provide a fallback image if no poster is available.

Suggested Media image fields:

```js
poster: {
  url: String,
  publicId: String
},
backdrop: {
  url: String,
  publicId: String
}
```

If an existing catalog uses `posterUrl` and `backdropUrl`, preserve compatibility or migrate carefully.

---

# 10. Security Requirements

Implement the following:

- `helmet` for secure HTTP headers.
- Strict CORS allowlist using configured frontend origin(s).
- Rate limiting on authentication endpoints.
- Request validation using Zod or Joi.
- Centralized error handler.
- Safe Mongoose query construction.
- ObjectId validation.
- Password hashing with bcrypt.
- JWT verification.
- Role-based admin middleware.
- Secure cookie settings when cookie authentication is selected.
- CSRF protection when required by the cookie strategy.
- File upload type/size validation.
- No secret values in source control.
- No stack traces or database details in production responses.
- Avoid logging passwords, tokens, cookies, or private user information.
- Prevent users from changing their own role through profile endpoints.
- Ensure a user can only access and update their own watchlist/history.
- Validate all media IDs and prevent unauthorized admin operations.

## Admin bootstrap

Do not make the first registered user an admin automatically in production.

Provide a safe documented bootstrap approach, such as a one-time local script or controlled environment-based admin creation process. Never expose an unauthenticated public endpoint that grants admin privileges.

---

# 11. Suggested Project Structure

```text
hdplay4u/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   │   ├── axios.js
│   │   │   ├── authApi.js
│   │   │   ├── mediaApi.js
│   │   │   └── userApi.js
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   ├── media/
│   │   │   ├── auth/
│   │   │   ├── admin/
│   │   │   └── common/
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── hooks/
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── Browse.jsx
│   │   │   ├── MediaDetails.jsx
│   │   │   ├── Watchlist.jsx
│   │   │   ├── Profile.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   └── AdminDashboard.jsx
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js
│   │   │   └── cloudinary.js
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   └── Media.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   ├── adminOnly.js
│   │   │   ├── validate.js
│   │   │   ├── upload.js
│   │   │   └── errorHandler.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── mediaController.js
│   │   │   └── userController.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── mediaRoutes.js
│   │   │   └── userRoutes.js
│   │   ├── services/
│   │   ├── validators/
│   │   ├── utils/
│   │   ├── seed/
│   │   │   └── seedMedia.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
│
├── .gitignore
├── README.md
└── package.json (optional root scripts)
```

Adjust this structure if the existing repository already has a clear convention.

---

# 12. Environment Configuration

## Backend `server/.env.example`

```env
NODE_ENV=development
PORT=5000

MONGO_URI=mongodb_connection_string

JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d

CLIENT_URL=http://localhost:5173

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

The exact JWT and cookie configuration must match the selected authentication strategy. Prefer a secure, HttpOnly cookie for browser sessions when the cross-origin deployment and CSRF configuration are correctly implemented.

## Frontend `client/.env.example`

```env
VITE_API_URL=http://localhost:5000/api
```

Important:
- Only non-secret values belong in `VITE_` variables.
- Never put MongoDB URI, JWT secret, or Cloudinary API secret in frontend variables.
- Add `.env` to `.gitignore`.
- Set production environment variables in the hosting provider dashboard.

---

# 13. Development and Implementation Phases

Implement in this order. Do not skip ahead if an earlier phase is broken.

## Phase 0 — Workspace inspection and baseline

1. Inspect repository and current app.
2. Identify existing catalog data and current UI.
3. Check Node and npm versions.
4. Check existing package scripts.
5. Run the current app/build if possible.
6. Record existing issues before editing.
7. Create a short implementation checklist.

**Acceptance criteria**
- Existing project is understood.
- Existing features and catalog data are preserved.
- Baseline build status is recorded.

## Phase 1 — Backend foundation

1. Initialize or inspect Express server.
2. Install required backend packages.
3. Configure dotenv.
4. Configure Helmet and CORS.
5. Configure MongoDB connection.
6. Add health endpoint.
7. Add centralized error handling.
8. Add User and Media schemas.
9. Add indexes.
10. Add a seed script with sample/demo media records.

**Acceptance criteria**
- Server starts successfully.
- MongoDB connection works when configured.
- Health endpoint responds.
- Seed script inserts valid records without creating duplicates on repeated runs.
- Invalid database configuration produces a clear error without leaking secrets.

## Phase 2 — Authentication and authorization

1. Implement registration.
2. Implement login.
3. Implement current-user endpoint.
4. Implement logout.
5. Implement auth middleware.
6. Implement admin-only middleware.
7. Add request validation.
8. Add rate limiting.
9. Add safe admin bootstrap script/documentation.

**Acceptance criteria**
- Valid user can register and log in.
- Duplicate email is rejected.
- Incorrect credentials are rejected.
- Password hash is never returned.
- Protected routes reject unauthenticated requests.
- Non-admin users cannot access admin endpoints.
- Users cannot promote themselves to admin.

## Phase 3 — Catalog APIs

1. Implement paginated list endpoint.
2. Add search.
3. Add filters.
4. Add sorting.
5. Add featured endpoint.
6. Add trending endpoint.
7. Add latest endpoint.
8. Add detail endpoint.
9. Add admin create/update/delete endpoints.

**Acceptance criteria**
- Combined filters work.
- Pagination metadata is correct.
- Invalid parameters return useful validation errors.
- Public APIs only return published content.
- Admin endpoints enforce authorization.

## Phase 4 — User features

1. Implement watchlist retrieval.
2. Implement add to watchlist.
3. Implement remove from watchlist.
4. Implement history retrieval.
5. Implement playback progress updates.
6. Implement history removal.

**Acceptance criteria**
- Watchlist is private to the logged-in user.
- Duplicate watchlist entries are prevented.
- Progress is validated.
- Users cannot edit another user's data.

## Phase 5 — Frontend foundation and integration

1. Configure React Router.
2. Configure Axios instance.
3. Add API modules.
4. Implement AuthContext.
5. Implement login and registration pages/forms.
6. Add protected route handling.
7. Connect home page to API.
8. Add loading, error, and empty states.

**Acceptance criteria**
- Frontend can register and log in through the API.
- Auth state is restored safely on refresh.
- API errors are displayed clearly.
- No hardcoded production API URL remains in source code.

## Phase 6 — Catalog UI

1. Build reusable PosterCard.
2. Build hero banner.
3. Build media rows and grid.
4. Build browse page.
5. Add search and filters.
6. Build media detail page.
7. Add responsive navigation.
8. Add trailer playback and fallback.

**Acceptance criteria**
- Catalog data comes from backend.
- Search and filters work together.
- Detail page handles missing optional fields.
- Layout works on mobile, tablet, and desktop.
- Missing images and unavailable trailers have graceful fallbacks.

## Phase 7 — Watchlist and history UI

1. Build watchlist page.
2. Add/remove watchlist actions.
3. Add continue-watching section.
4. Save playback progress at a reasonable interval.
5. Resume playback where supported.
6. Handle completed items.

**Acceptance criteria**
- Changes persist in MongoDB.
- UI updates after successful API responses.
- Playback progress is not sent on every video frame.
- Failed progress requests do not crash the player.

## Phase 8 — Admin dashboard

1. Build admin route protection.
2. Build catalog management table/grid.
3. Build create/edit form.
4. Add image uploader.
5. Add delete confirmation.
6. Add featured/latest/trending controls.
7. Add success/error feedback.

**Acceptance criteria**
- Only admins can open and use admin functions.
- Form validation matches backend validation.
- Image upload works when Cloudinary is configured.
- Admin can still manage records without image upload if Cloudinary is unavailable and the design permits URL entry.
- Destructive actions require confirmation.

## Phase 9 — Testing and hardening

1. Test all API routes.
2. Test auth and authorization.
3. Test validation edge cases.
4. Test empty database behavior.
5. Test image upload failure.
6. Test unavailable trailer.
7. Test responsive layouts.
8. Run production builds.
9. Check console and network errors.
10. Check `.gitignore` and secret exposure.

**Acceptance criteria**
- No known critical auth or authorization issue.
- Production frontend build succeeds.
- Backend starts in production mode.
- No secrets are committed.
- Core user flows work end to end.

## Phase 10 — Free-tier deployment

1. Create MongoDB Atlas free cluster if eligible.
2. Configure database user and network access securely.
3. Deploy Express API to a free-tier provider such as Render, if available for the account and region.
4. Configure backend environment variables.
5. Deploy Vite frontend to Vercel Hobby or another suitable free static host.
6. Configure frontend API URL.
7. Configure exact CORS origin.
8. Test deployed registration, login, catalog, watchlist, and admin flows.
9. Document cold-start behavior and service quotas.

**Acceptance criteria**
- Frontend loads over HTTPS.
- Backend health endpoint responds.
- Frontend can communicate with backend.
- Database connection works.
- Auth cookies/tokens work in production.
- No localhost URL is used in production requests.

---

# 14. Local Setup Commands (Windows PowerShell)

Use the commands appropriate to the current repository. Do not overwrite existing files without inspection.

## Create folders (only if starting from an empty workspace)

```powershell
mkdir hdplay4u
cd hdplay4u
mkdir client
mkdir server
```

## Backend setup

```powershell
cd server
npm init -y
npm install express mongoose dotenv cors helmet bcrypt jsonwebtoken cookie-parser express-rate-limit zod cloudinary multer
npm install -D nodemon
```

Add scripts to `server/package.json`:

```json
{
  "scripts": {
    "start": "node src/server.js",
    "dev": "nodemon src/server.js",
    "seed": "node src/seed/seedMedia.js"
  }
}
```

## Frontend setup (if not already created)

From the project root:

```powershell
npm create vite@latest client -- --template react
cd client
npm install
npm install axios react-router-dom lucide-react
```

Install and configure Tailwind according to the version selected for the project. Check the official Tailwind + Vite installation instructions rather than mixing configuration from different major versions.

## Run locally

Terminal 1:

```powershell
cd server
npm run dev
```

Terminal 2:

```powershell
cd client
npm run dev
```

Default local addresses:

```text
Frontend: http://localhost:5173
Backend:  http://localhost:5000
Health:   http://localhost:5000/api/health
```

---

# 15. Testing Checklist

## Authentication
- [ ] Register with valid details.
- [ ] Reject invalid email.
- [ ] Reject weak/invalid password according to policy.
- [ ] Reject duplicate email.
- [ ] Login with correct credentials.
- [ ] Reject incorrect credentials.
- [ ] Get current user.
- [ ] Logout.
- [ ] Reject protected route without auth.
- [ ] Reject admin route for normal user.

## Media
- [ ] List media.
- [ ] Search by title.
- [ ] Filter by type.
- [ ] Filter by industry.
- [ ] Filter by language.
- [ ] Filter by genre.
- [ ] Combine filters.
- [ ] Paginate results.
- [ ] Get featured media.
- [ ] Get latest media.
- [ ] Get media details.
- [ ] Reject invalid ObjectId.
- [ ] Hide unpublished media from public results.

## Watchlist and history
- [ ] Get watchlist.
- [ ] Add item.
- [ ] Prevent duplicate item.
- [ ] Remove item.
- [ ] Save playback progress.
- [ ] Update existing progress.
- [ ] Get history.
- [ ] Remove history item.
- [ ] Verify user isolation.

## Admin
- [ ] Create media.
- [ ] Update media.
- [ ] Delete media.
- [ ] Upload poster.
- [ ] Upload backdrop.
- [ ] Reject unsupported file type.
- [ ] Reject oversized file.
- [ ] Reject non-admin operations.

## Frontend
- [ ] Desktop layout.
- [ ] Tablet layout.
- [ ] Mobile layout.
- [ ] Loading skeletons.
- [ ] Empty states.
- [ ] API error states.
- [ ] Missing poster fallback.
- [ ] Unavailable trailer fallback.
- [ ] Auth refresh behavior.
- [ ] Protected page redirect.

---

# 16. Deployment Notes and Free-Tier Constraints

## MongoDB Atlas
- Use the free cluster tier if currently available.
- Keep credentials in backend environment variables.
- Restrict network access as much as practical.
- Do not expose database connection strings.
- Monitor the storage limit.
- Use a database user with only required permissions.

## Render or equivalent backend host
- Confirm the current free plan is available.
- Free instances may spin down after inactivity.
- Expect a cold-start delay.
- Configure `PORT` from `process.env.PORT`.
- Add a health check path if supported.
- Do not use an in-memory store for persistent user data.

## Vercel or equivalent frontend host
- Deploy the Vite build output.
- Configure SPA rewrites so client-side routes resolve to `index.html`.
- Set `VITE_API_URL` to the deployed API base URL.
- Ensure the chosen plan's terms allow the intended use.

## Cloudinary
- Stay within current free monthly credits and storage/bandwidth quotas.
- Monitor usage.
- Keep secrets on the backend.
- Use optimized image transformations and sensible dimensions.
- Avoid repeatedly uploading duplicate assets.

## Cost statement
The target is ₹0 initial hosting cost, not a guarantee of unlimited free usage. Domain purchases, over-quota usage, higher availability, large media storage, and video bandwidth may incur charges. Obtain approval before enabling any paid resource.

---

# 17. README Requirements

Create a root `README.md` containing:

1. Project overview.
2. Features and roles.
3. Technology stack.
4. Architecture diagram.
5. Folder structure.
6. Prerequisites.
7. Local setup.
8. Environment variables.
9. Database setup.
10. Seed instructions.
11. Admin bootstrap instructions.
12. API endpoint summary.
13. Testing instructions.
14. Deployment instructions.
15. Free-tier limitations.
16. Legal media-use note.
17. Troubleshooting.

---

# 18. Definition of Done

The MVP is complete only when all of the following are true:

- [ ] Existing catalog/UI has been preserved or migrated correctly.
- [ ] React frontend builds successfully.
- [ ] Express backend starts successfully.
- [ ] MongoDB connection works.
- [ ] User registration and login work.
- [ ] Passwords are hashed.
- [ ] Protected routes work.
- [ ] Admin-only routes are enforced server-side.
- [ ] Media catalog is database-driven.
- [ ] Search, filtering, and pagination work.
- [ ] Media detail page works.
- [ ] Authorized trailer/demo playback works.
- [ ] Watchlist persists per user.
- [ ] Watch history/progress persists per user.
- [ ] Admin can manage media.
- [ ] Image upload works when configured.
- [ ] Responsive UI works on mobile and desktop.
- [ ] Loading, error, and empty states exist.
- [ ] No secret is committed or exposed to the frontend.
- [ ] `.env.example` files are present.
- [ ] README is complete.
- [ ] Deployment configuration is documented.
- [ ] No unauthorized copyrighted content is hosted or distributed.

---

# 19. Final Instruction to Antigravity

Start with **Phase 0: inspect the existing workspace**. Report the current structure and identify existing catalog data before modifying anything.

Then implement one phase at a time. At the end of each phase:

1. Summarize files created or changed.
2. Explain the implementation briefly.
3. Run relevant tests/build commands.
4. Report any errors and fix them before moving forward.
5. Update the project checklist.
6. Do not silently skip incomplete requirements.

Prioritize a working, secure, maintainable MVP over unnecessary complexity. Keep the initial solution within free-tier constraints and ask before introducing any paid service.

**Project outcome:** A complete, responsive HDPlay 4u movie and web-series catalog platform with authentication, search, filters, watchlist, playback progress, admin management, and free-tier deployment readiness.
