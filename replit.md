# Shrimp Farm Operations Management System

## Version History

### V1.2 - Excel Migration System (April 2026)
**New table:** `import_logs` - Tracks Excel import row status (imported/updated/skipped/conflict)

**New files:**
- `server/services/shrimpNormalizationService.ts` - Feed type parser, health status normalizer, Vietnamese decimal handler, transfer pond chain resolver
- `server/services/shrimpImportService.ts` - Excel parser, column auto-detection, DOC correction for transfer ponds, conflict resolution
- `scripts/import_shrimp_excel.ts` - CLI migration script with dry-run and apply modes

**Migration capabilities:**
- Parses 7 Excel files (đợt 1-7), 19 sheets, 18 ponds, 538 daily reports
- Auto-detects variable column layouts (with/without per-feeding columns Cữ 1-6)
- Handles pond transfer chains: F→D→B with correct DOC offset from original stocking date
- Normalizes Vietnamese feed types (Plakes, Số 0, No.0,3, etc.) to canonical codes (NO_0, NO_03, etc.)
- Normalizes health statuses (Khỏe→GOOD, trống ruột→BAD, etc.)
- Handles Vietnamese decimal commas (4,5 → 4.5)
- Conflict-safe: updates only Excel-sourced fields, preserves app-only data
- Admin API: POST /api/admin/import-excel with mode=dry-run|apply

**Commands:**
- `npx tsx scripts/import_shrimp_excel.ts --dry-run` — Preview import
- `npx tsx scripts/import_shrimp_excel.ts --apply` — Execute live import

### V1.1 - Schema Enhancement (April 2026)
**New tables added:**
- `daily_report_feed_types` - Multi-feed tracking per daily report (child table)
- `pcr_results` - PCR lab test results linked to daily reports and ponds
- `shrimp_statuses` - Catalog of shrimp health status codes
- `pcr_diseases` - Catalog of PCR-testable diseases (EHP, WSSV, AHPND, etc.)
- `feed_additives` - Catalog of feed additive types

**New daily_reports columns:**
- `no2_mg_l`, `nh3_mg_l`, `calcium_mg_l`, `magnesium_mg_l`, `potassium_mg_l`, `alkalinity_mg_l` - Extended water chemistry
- `water_change_percent` - Water change percentage tracking
- `harvested_amount_kg` - Daily harvest amount (source-of-truth)

**Frontend updates:**
- Daily Report form: New water chemistry fields (NO₂, NH₃, Ca, Mg, K, Alkalinity), water change %, multi-feed checkbox selection, PCR test results section
- Catalogs page: 3 new tabs (Shrimp Status, PCR Diseases, Feed Additives) with full CRUD

### V1.0 - Fresh Snapshot (January 2026)
**Clean database state** - No pond or daily report data
- Users table: Contains admin, manager, employee accounts
- Alerts table: Contains alert configurations
- All other tables: Empty (ponds, daily_reports, sensor_readings, harvests, etc.)
- Ready for production data entry

**To restore to this state**, use the SQL cleanup queries to delete all data except users and alerts tables.

---

## Pending Tasks (Reminder)

**Set up Alert Notifications (Plivo + Resend)**
- Need to configure: Email, SMS, and Voice call alerts for triggered alerts
- Services to set up:
  - **Plivo** (for SMS and Voice calls - cheaper for Vietnam): https://www.plivo.com
  - **Resend** (for Email - free tier): https://resend.com
- Credentials needed:
  - Plivo Auth ID
  - Plivo Auth Token
  - Plivo Phone Number
  - Resend API Key
- Test contacts:
  - Email: iuieu@yahoo.com
  - US Phone: +1 425 274 5670
  - Vietnam Phone: +84 38488 3640

## Overview

A full-stack web application for managing shrimp farming operations across 36+ ponds. The system provides real-time monitoring, daily reporting, alerts, and bilingual support (English/Vietnamese). It features role-based access control with three user levels (Admin, Manager, Employee), pond status tracking, sensor data visualization, and an AI-assisted farm chatbot.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **Styling**: Tailwind CSS v4 with CSS variables for theming (light/dark mode support)
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **State Management**: React Context API for global state (Auth, Language, Theme, AppData)
- **Data Fetching**: TanStack React Query for server state management
- **Charts**: Recharts library for data visualization
- **Forms**: React Hook Form with Zod validation

### Backend Architecture
- **Framework**: Express.js 5 with TypeScript
- **API Style**: RESTful JSON API
- **Development Server**: Vite dev server with HMR, proxied through Express
- **Production Build**: esbuild bundles server, Vite bundles client

### Data Storage
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts` contains all type definitions
- **Migrations**: Drizzle Kit manages database migrations in `./migrations`
- **Current State**: In-memory storage implementation in `server/storage.ts` with interface ready for database migration

### Authentication & Authorization
- **Auth Method**: Username/password with mock users (no persistent sessions yet)
- **Roles**: ADMIN (full access), MANAGER (management features), EMPLOYEE (limited to assigned ponds)
- **Permission System**: Role-based permissions checked via `hasPermission()` and `canAccessPond()` helpers

### Project Structure
```
├── client/src/           # React frontend
│   ├── components/       # UI components (shadcn/ui + custom)
│   ├── contexts/         # React Context providers
│   ├── pages/            # Route page components
│   ├── hooks/            # Custom React hooks
│   └── lib/              # Utilities and query client
├── server/               # Express backend
│   ├── index.ts          # Server entry point
│   ├── routes.ts         # API route definitions
│   ├── storage.ts        # Data storage interface
│   └── vite.ts           # Vite dev server setup
├── shared/               # Shared types and schemas
│   └── schema.ts         # Zod schemas and TypeScript types
└── migrations/           # Database migrations
```

### Key Design Decisions
1. **Monorepo Structure**: Client and server share types via `shared/` directory, ensuring type safety across the stack
2. **In-Memory Storage First**: Storage interface (`IStorage`) allows swapping implementations - currently mock data, ready for PostgreSQL
3. **Bilingual Support**: All UI text uses translation keys via `useLanguage()` context, supporting English and Vietnamese
4. **Component Library**: Uses shadcn/ui for consistent, accessible, and customizable UI components

## Recent Changes (January 2026)

### Inventory Page
- Track feed, treatment, and supplement usage across all ponds
- Summary cards showing total feed used (kg), treatment applications, supplement applications
- Date range filtering: Last 7/30/90 days or custom date range
- Pond filtering with select all/clear functionality
- Tabbed interface for Feed, Treatments, and Supplements usage details
- Bilingual support (English/Vietnamese)

### Help Guide / Orientation Page
- **Protected Help Guide** (`/app/orientation`): Comprehensive feature guide for logged-in users
- **Public Help Guide** (`/guide`): Publicly accessible orientation page for anyone
- Role-based permissions explained with descriptions
- Feature sections with accordion-style expandable details
- Quick tips for language toggle, dark mode, chatbot usage
- Getting started checklist for new users
- Bilingual support with language toggle on public page

### Enhanced Chatbot
- Added inventory data access: Ask about "inventory", "feed usage", "treatment usage", "supplement usage"
- Shows feed usage (kg) by type for last 30 days
- Shows treatment and supplement application counts
- Updated default help message and suggestions

### Pond CRUD Operations
- Admin and Manager roles can create new ponds with duplicate ID checking
- Edit pond ID, name, status, and shrimp type via modal interface
- Activate/deactivate ponds (inactive ponds shown with reduced opacity)
- Server-side role enforcement on POST/PATCH /api/ponds endpoints

### Enhanced Daily Report
- **Health Status Section**: Dropdown with Good/Observing/Bad options, Mortality field moved here
- **Feed Type Dropdown**: Populated from /api/catalogs/feed-types
- **Diagnoses Section**: Add multiple diseases with type, severity (LOW/MEDIUM/HIGH), and notes
- **Treatments & Supplements**: Persisted with full data structures

### Advanced Trending Analysis (Dashboard)
- 4-column grid layout for selectors: Ponds, Metrics, Diagnoses, Treatments & Supplements
- Full-width Recharts LineChart with increased height (h-80)
- Diagnosis event markers overlaid using ReferenceLine with severity color coding
- Legend showing selected diagnosis events

### User Management (Settings)
- Admin-only User Management section in Settings page
- CRUD operations: Create, Edit, Delete users
- Password reset functionality for any user
- API routes with role-based access control (Admin only for mutations)
- GET /api/users protected to Admin/Manager only
- All user management actions logged to Audit Logs (CREATE_USER, UPDATE_USER, RESET_PASSWORD, DELETE_USER)
- Security: Admins cannot delete their own account, passwords redacted in audit logs

### Recent Activities (Dashboard)
- Shows recent daily report submissions with pond ID, DOC, timestamp
- Health status comparison (yesterday vs today) with color-coded indicators
- O(1) optimized lookups using Map-based data structures

### Database Migration (January 2026)
- Migrated from in-memory storage to PostgreSQL using Drizzle ORM
- Created database tables for all entities: users, ponds, sensor_readings, daily_reports, pond_transfers, alerts, alert_rules, diagnoses, catalog tables, audit_logs, sessions
- Database storage implementation in server/db-storage.ts
- Automatic fallback to in-memory storage if DATABASE_URL not set
- Seed script in server/seed.ts to populate initial data

### Persistent Session Management
- Sessions stored in PostgreSQL database for persistence across restarts
- In-memory session cache for performance optimization
- Sessions expire after 7 days
- Login creates session in database, logout deletes it

### Enhanced Harvest Tracking (January 2026)
- **Date Range Selection**: Three options when creating harvest - Since Last Harvest, Past 90 Days, Past 30 Days
- **Aggregated Data**: Automatically calculates total feed, total mortality, biomass from daily reports within the date range
- **Water Quality Snapshot**: Captures DO, temperature, pH from the latest report in the range
- **Media Collection**: Collects photos and videos from daily reports to show growth progression
- **Public Harvest Summary**: Shareable public page at `/harvest/:publicId` (no authentication required)
- **QR Code Generation**: Uses qrcode.react library to generate scannable QR codes for harvest summaries
- **Success Modal**: After recording harvest, shows QR code and copyable public link
- **Harvest Schema Fields**: startDate, endDate, dateRangeType, totalFeedKg, totalMortalityKg, biomassKg, shrimpTypeKey, dissolvedOxygen, temperature, pH, mediaUrls, publicId

## External Dependencies

### Database
- **PostgreSQL**: Required for production (DATABASE_URL environment variable)
- **Drizzle ORM**: Database toolkit with type-safe queries
- **connect-pg-simple**: PostgreSQL session store (prepared for session management)

### Frontend Libraries
- **@radix-ui/***: Accessible UI primitives (dialog, dropdown, tabs, etc.)
- **@tanstack/react-query**: Server state management and caching
- **recharts**: Chart components for data visualization
- **lucide-react**: Icon library
- **date-fns**: Date formatting utilities
- **embla-carousel-react**: Carousel component
- **vaul**: Drawer component
- **cmdk**: Command menu component
- **qrcode.react**: QR code generation for harvest summaries

### Build Tools
- **Vite**: Frontend build tool with React plugin
- **esbuild**: Server bundler for production
- **TypeScript**: Type checking across the stack
- **Tailwind CSS**: Utility-first CSS framework

### Testing
- **Playwright**: End-to-end testing framework
- **Test Location**: `tests/integration.spec.ts`
- **Config**: `playwright.config.ts`
- **Run Tests**: `npx playwright test`
- **Run with UI**: `npx playwright test --ui`

## Integration Tests

Key integration tests covering critical user flows:

1. **Public Pages**
   - Public guide accessible without login (`/guide`)
   - Language toggle works (EN/VI)

2. **Authentication**
   - Login page loads correctly
   - Admin can login successfully
   - Invalid credentials show error

3. **Protected Routes**
   - Dashboard loads with summary cards
   - Ponds page shows pond list
   - Inventory page loads with filters and tabs
   - Help guide page loads for logged-in users

4. **Logout**
   - User can logout successfully

**Test Credentials:**
- Admin: username: `admin`, password: `admin123`
- Manager: username: `manager`, password: `manager123`
- Employee: username: `employee`, password: `employee123`

### Development Tools
- **@replit/vite-plugin-***: Replit-specific development enhancements (error overlay, cartographer, dev banner)