import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";

if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
  throw new Error("Google OAuth credentials not provided");
}

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: sessionTtl,
    },
  });
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  // Google OAuth Strategy
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        callbackURL: process.env.GOOGLE_REDIRECT_URI || "/api/auth/google/callback",
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!email) {
            return done(new Error("No email provided by Google"), false);
          }

          // Check if user already exists
          let user = await storage.getUserByEmail(email);
          
          if (!user) {
            // Create new user - we'll determine role later based on signup flow
            user = await storage.upsertUser({
              email,
              name: profile.displayName,
              profileImageUrl: profile.photos?.[0]?.value,
            });
          } else {
            // Update existing user info
            user = await storage.upsertUser({
              id: user.id,
              email,
              name: profile.displayName,
              profileImageUrl: profile.photos?.[0]?.value,
              role: user.role, // Keep existing role
              phone: user.phone, // Keep existing phone
            });
          }

          return done(null, user);
        } catch (error) {
          return done(error, false);
        }
      }
    )
  );

  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (error) {
      done(error, null);
    }
  });

  // Auth routes
  app.get("/api/auth/google", (req, res, next) => {
    // Store signup type in session for post-auth processing
    const signupType = req.query.type as string; // 'user' or 'volunteer'
    if (signupType) {
      (req.session as any).signupType = signupType;
    }
    
    passport.authenticate("google", {
      scope: ["profile", "email"],
    })(req, res, next);
  });

  app.get("/api/auth/google/callback", 
    passport.authenticate("google", {
      failureRedirect: "/?error=auth_failed",
    }),
    async (req, res) => {
      // Handle post-auth user setup based on signup type
      const signupType = (req.session as any).signupType;
      const user = req.user as any;
      
      if (signupType && user) {
        try {
          await storage.upsertUser({
            ...user,
            role: signupType === 'volunteer' ? 'volunteer' : 'user',
          });
          
          // If volunteer, create initial status entry
          if (signupType === 'volunteer') {
            await storage.upsertVolunteerStatus({
              userId: user.id,
              isActive: false,
            });
          }
        } catch (error) {
          console.error("Error setting up user after auth:", error);
        }
        
        delete (req.session as any).signupType;
      }
      
      res.redirect("/");
    }
  );

  app.post("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });
}

export const isAuthenticated: RequestHandler = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Unauthorized" });
};
