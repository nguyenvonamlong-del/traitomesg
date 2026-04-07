# Shrimp Farm Operations Management System

## Overview

A full-stack web application for managing shrimp farming operations across multiple ponds. The system provides real-time monitoring, daily reporting, alerts, and trilingual support (English/Vietnamese/Korean). It features role-based access control with three user levels (Admin, Manager, Employee), pond status tracking, sensor data visualization, an AI-assisted farm chatbot, and comprehensive inventory management. The system is designed for scalability and aims to streamline farm operations, improve data-driven decision-making, and enhance productivity in shrimp aquaculture.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter
- **Styling**: Tailwind CSS v4 with CSS variables (light/dark mode)
- **UI Components**: shadcn/ui built on Radix UI
- **State Management**: React Context API
- **Data Fetching**: TanStack React Query
- **Charts**: Recharts
- **Forms**: React Hook Form with Zod validation

### Backend Architecture
- **Framework**: Express.js 5 with TypeScript
- **API Style**: RESTful JSON API
- **Development Server**: Vite dev server proxied through Express
- **Production Build**: esbuild for server, Vite for client

### Data Storage
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts`
- **Migrations**: Drizzle Kit
- **Current State**: PostgreSQL database, with in-memory fallback.

### Authentication & Authorization
- **Auth Method**: Username/password with mock users
- **Roles**: ADMIN, MANAGER, EMPLOYEE
- **Permission System**: Role-based via `hasPermission()` and `canAccessPond()`

### Key Design Decisions
- **Monorepo Structure**: Client and server share types via `shared/` for type safety.
- **Trilingual Support**: UI supports English, Vietnamese, and Korean via `text()` helper with Korean fallback to English.
- **Component Library**: shadcn/ui for consistent, accessible UI.
- **Data Migration System**: Robust Excel migration for historical data, handling variable layouts, pond transfer chains, data normalization, and conflict resolution.
- **Pond Transfer Enrichment**: Automatically parses Vietnamese notes to extract and enrich transfer details like biomass, shrimp size, and count.
- **Stocking Count Tracking**: Stores the initial shrimp stocking count ("Lượng tôm thả") per pond from Excel data. Auto-enriched on startup for existing ponds.
- **Transfer-Aware Biomass**: Net Biomass formula accounts for transfers (in/out with transfer mortality) and harvests: `Food Fed - Mortality + Transfer In (net) - Transfer Out - Harvested`.
- **Comprehensive Daily Reports**: Enhanced daily report forms to capture detailed water chemistry, multi-feed types, PCR test results, diagnoses, treatments, and supplements.
- **Advanced Trending Analysis**: Dashboard features granular filtering for ponds, metrics, diagnoses, and treatments with overlaid diagnosis event markers on charts.
- **Harvest Tracking**: Enhanced harvest tracking with date range selection, aggregated data calculation (feed, mortality, biomass), water quality snapshots, shrimp size (g), media collection, and public shareable summaries with QR codes.
- **Data Verification Service**: Server-side service (`server/services/dataVerificationService.ts`) that checks for missing feed data, missing water quality, consecutive missing report days, and abnormal mortality spikes. Triggered via `POST /api/data-verification/run` from the Alerts page.
- **Pond Source Information**: Ponds have fields for genetic line, hatchery, post-larva stage/age, farm source, harvest category, and media uploads. Editable from pond details page. Displayed on public harvest QR page.

## External Dependencies

### Database
- **PostgreSQL**: Primary production database.
- **Drizzle ORM**: Type-safe ORM for PostgreSQL.
- **connect-pg-simple**: PostgreSQL session store.

### Frontend Libraries
- **@radix-ui/***: Accessible UI primitives.
- **@tanstack/react-query**: Server state management.
- **recharts**: Charting library.
- **lucide-react**: Icon library.
- **date-fns**: Date manipulation.
- **embla-carousel-react**: Carousel component.
- **vaul**: Drawer component.
- **cmdk**: Command menu.
- **qrcode.react**: QR code generation.

### Build Tools
- **Vite**: Frontend build.
- **esbuild**: Server bundling.
- **TypeScript**: Language.
- **Tailwind CSS**: Styling framework.

### Testing
- **Playwright**: End-to-end testing.

### Communication Services (Pending Setup)
- **Plivo**: For SMS and Voice call alerts.
- **Resend**: For Email alerts.