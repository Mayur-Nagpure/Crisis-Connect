# CrisisConnect - Emergency Response Platform

## Overview

CrisisConnect is a highly responsive emergency response platform that connects people in crisis with nearby volunteers instantly. The system enables anyone to submit emergency requests without authentication, while registered volunteers receive real-time notifications and can respond to nearby emergencies. The platform features live mapping capabilities showing volunteer locations and active emergencies, with dual authentication flows for users and volunteers through Google OAuth.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **React 18 with TypeScript**: Modern React application with strict typing
- **Component System**: Shadcn UI components with Radix UI primitives for accessibility
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: React Query (TanStack Query) for server state and caching
- **Mapping**: LeafletJS integration for real-time location visualization
- **Build System**: Vite for fast development and optimized production builds

### Backend Architecture
- **Express.js with TypeScript**: RESTful API server with type safety
- **Session-based Authentication**: Express sessions with PostgreSQL storage using connect-pg-simple
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Real-time Updates**: WebSocket support for instant emergency notifications
- **Location Services**: Geolocation API integration with manual location fallback
- **Phone Validation**: Indian phone number validation with +91 format support

### Database Design
- **PostgreSQL**: Primary database with Neon serverless connection
- **Tables**: Users (dual role support), volunteer status tracking, emergency requests, emergency responses, and sessions
- **Geospatial Data**: Latitude/longitude coordinates for location-based matching
- **Auto-creation**: Database schema automatically created on server startup

### Authentication System
- **Google OAuth 2.0**: Separate authentication flows for users and volunteers
- **Passport.js**: Authentication middleware with Google strategy
- **Role-based Access**: User role differentiation (user/volunteer) with appropriate route protection
- **Session Management**: Secure session handling with HTTP-only cookies

### Emergency Request Flow
- **Anonymous Submissions**: No authentication required for emergency requests
- **Real-time Matching**: Geolocation-based volunteer notification system
- **Status Tracking**: Request lifecycle management (active, responded, resolved, cancelled)
- **Response Coordination**: Volunteer response tracking and management

### Location Services
- **Automatic Detection**: Browser geolocation API integration
- **Manual Entry**: Fallback location input system
- **Real-time Tracking**: Live volunteer location updates
- **Proximity Matching**: Distance-based emergency-volunteer pairing

## External Dependencies

### Core Services
- **Neon Database**: Serverless PostgreSQL hosting for production data storage
- **Google OAuth**: Authentication service for user and volunteer login flows
- **LeafletJS & OpenStreetMap**: Free mapping solution for location visualization

### Key Libraries
- **Drizzle ORM**: Database operations with TypeScript integration
- **React Query**: Server state management and caching
- **Shadcn UI**: Component library built on Radix UI primitives
- **Passport.js**: Authentication middleware for OAuth integration
- **WebSocket (ws)**: Real-time communication for emergency notifications

### Development Tools
- **Vite**: Build tool and development server
- **TypeScript**: Static type checking across the full stack
- **Tailwind CSS**: Utility-first CSS framework
- **ESBuild**: Fast JavaScript bundling for production builds