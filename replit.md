# AI Chat Application

## Overview

This is a full-stack AI chat application built with React frontend and Express backend. The application provides a ChatGPT-like interface for users to have conversations with an AI assistant powered by OpenAI's API through Replit's AI Integrations. Messages are persisted in a PostgreSQL database, allowing conversation history to be maintained across sessions.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state and caching
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **Build Tool**: Vite with React plugin
- **Key Libraries**: 
  - react-markdown for rendering AI responses
  - framer-motion for animations
  - date-fns for timestamp formatting

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Runtime**: Node.js with tsx for TypeScript execution
- **API Pattern**: REST API with typed route definitions in `shared/routes.ts`
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **AI Integration**: OpenAI SDK configured for Replit AI Integrations (uses `AI_INTEGRATIONS_OPENAI_API_KEY` and `AI_INTEGRATIONS_OPENAI_BASE_URL` environment variables)

### Data Storage
- **Database**: PostgreSQL (configured via `DATABASE_URL` environment variable)
- **Schema Location**: `shared/schema.ts` - defines the messages table with id, content, role, and createdAt fields
- **Migrations**: Drizzle Kit with migrations output to `./migrations` directory
- **Schema Push**: Use `npm run db:push` to sync schema changes

### Project Structure
- `client/` - React frontend application
  - `src/components/` - UI components including chat-specific components
  - `src/pages/` - Page components (Home, NotFound)
  - `src/hooks/` - Custom React hooks including `use-chat.ts` for chat operations
  - `src/lib/` - Utilities and query client configuration
- `server/` - Express backend
  - `routes.ts` - API endpoint definitions
  - `storage.ts` - Database access layer
  - `db.ts` - Database connection setup
  - `replit_integrations/` - Pre-built integration modules (batch, chat, image)
- `shared/` - Shared code between frontend and backend
  - `schema.ts` - Drizzle database schema
  - `routes.ts` - Typed API route definitions with Zod validation

### Build and Development
- **Development**: `npm run dev` runs the full-stack app with Vite dev server and HMR
- **Production Build**: `npm run build` uses custom build script with esbuild for server and Vite for client
- **Type Checking**: `npm run check` runs TypeScript compiler

## External Dependencies

### AI Services
- **OpenAI API**: Accessed through Replit AI Integrations blueprint. Uses environment variables:
  - `AI_INTEGRATIONS_OPENAI_API_KEY` - API key for authentication
  - `AI_INTEGRATIONS_OPENAI_BASE_URL` - Base URL for the OpenAI-compatible endpoint
  - Model used: `gpt-5.1` for chat completions

### Database
- **PostgreSQL**: Required for message persistence. Connection via `DATABASE_URL` environment variable. Uses `connect-pg-simple` for session storage compatibility.

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit` - Database ORM and migration tooling
- `drizzle-zod` - Schema validation integration
- `openai` - OpenAI SDK for AI completions
- `@tanstack/react-query` - Server state management
- Radix UI primitives - Accessible UI component foundations
- `zod` - Runtime type validation for API contracts