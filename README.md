# CrisisConnect - Emergency Response Platform

CrisisConnect is a highly responsive web application that connects people in crisis with nearby volunteers instantly. Built with React, Express.js, PostgreSQL, and Google OAuth.

## Features

- **Emergency Request System**: Anyone can submit emergency requests without login
- **Volunteer Network**: Registered volunteers receive nearby emergency notifications
- **Real-time Map**: LeafletJS map showing volunteer locations and active emergencies
- **Google OAuth**: Separate authentication flows for users and volunteers
- **Location Services**: Automatic and manual location input with geolocation support
- **Indian Phone Validation**: Validates Indian phone numbers (+91 format)
- **Responsive Design**: Works seamlessly on mobile and desktop

## Tech Stack

### Frontend
- React 18 with TypeScript
- Tailwind CSS for styling
- Shadcn UI components
- LeafletJS for mapping
- React Query for state management
- Wouter for routing

### Backend
- Express.js with TypeScript
- PostgreSQL with Drizzle ORM
- Google OAuth 2.0 authentication
- WebSocket support for real-time updates
- Session-based authentication

## Quick Start

### Prerequisites
- Node.js 18+ 
- PostgreSQL database
- Google OAuth credentials

### Environment Setup

Create a `.env` file in the root directory:

```env
# Database
DATABASE_URL=postgresql://username:password@host:port/database?sslmode=require

# Session
SESSION_SECRET=your_very_long_random_secret_key_here

# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback

# Server
NODE_ENV=development
PORT=5000
