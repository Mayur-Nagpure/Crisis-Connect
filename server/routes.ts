import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./auth";
import { z } from "zod";
import { insertEmergencyRequestSchema, insertVolunteerStatusSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Example: Express route to set user role
  app.post('/api/user/setRole', isAuthenticated, async (req, res) => {
    try {
      const user = req.user;
      const { role } = req.body;

      if (!['volunteer', 'user'].includes(role)) {
        return res.status(400).json({ message: 'Invalid role' });
      }

      await storage.updateUserRole(user.id, role);

      res.json({ message: `Role updated to ${role}` });
    } catch (error) {
      console.error('Error updating user role:', error);
      res.status(500).json({ message: 'Failed to update role' });
    }
  });




  // Stats endpoint (public)
  app.get('/api/stats', async (req, res) => {
    try {
      const stats = await storage.getStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Emergency request routes
  app.post('/api/emergency/request', async (req, res) => {
    try {
      const requestSchema = insertEmergencyRequestSchema.extend({
        phone: z.string().regex(/^(\+91[\-\s]?)?[0]?(91)?[789]\d{9}$/, "Invalid Indian phone number"),
      });

      const validatedData = requestSchema.parse(req.body);

      const request = await storage.createEmergencyRequest(validatedData);

      res.json({
        success: true,
        requestId: request.id,
        message: "Emergency request submitted successfully"
      });
    } catch (error) {
      console.error("Error creating emergency request:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create emergency request" });
    }
  });

  app.get('/api/emergency/active', async (req, res) => {
    try {
      const requests = await storage.getActiveEmergencyRequests();
      res.json(requests);
    } catch (error) {
      console.error("Error fetching active requests:", error);
      res.status(500).json({ message: "Failed to fetch emergency requests" });
    }
  });

  // Volunteer routes
  app.get('/api/volunteer/requests/nearby', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      if (user.role !== 'volunteer') {
        return res.status(403).json({ message: "Access denied. Volunteers only." });
      }

      const radiusKm = parseInt(req.query.radius as string) || 10; // Default 10km radius
      const requests = await storage.getEmergencyRequestsNearVolunteer(user.id, radiusKm);

      res.json(requests);
    } catch (error) {
      console.error("Error fetching nearby requests:", error);
      res.status(500).json({ message: "Failed to fetch nearby requests" });
    }
  });

  app.post('/api/volunteer/status', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      if (user.role !== 'volunteer') {
        return res.status(403).json({ message: "Access denied. Volunteers only." });
      }

      const statusSchema = insertVolunteerStatusSchema.extend({
        currentLat: z.number().transform(val => val.toString()).optional(),
        currentLng: z.number().transform(val => val.toString()).optional(),
      });

      const validatedData = statusSchema.parse({
        ...req.body,
        userId: user.id,
      });

      const status = await storage.upsertVolunteerStatus(validatedData);
      res.json(status);
    } catch (error) {
      console.error("Error updating volunteer status:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update volunteer status" });
    }
  });

  app.get('/api/volunteer/status', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      if (user.role !== 'volunteer') {
        return res.status(403).json({ message: "Access denied. Volunteers only." });
      }

      const status = await storage.getVolunteerStatus(user.id);
      res.json(status);
    } catch (error) {
      console.error("Error fetching volunteer status:", error);
      res.status(500).json({ message: "Failed to fetch volunteer status" });
    }
  });

  app.post('/api/volunteer/respond', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      if (user.role !== 'volunteer') {
        return res.status(403).json({ message: "Access denied. Volunteers only." });
      }

      const { requestId } = req.body;
      if (!requestId) {
        return res.status(400).json({ message: "Request ID is required" });
      }

      const response = await storage.createEmergencyResponse({
        requestId,
        volunteerId: user.id,
        status: 'accepted',
      });

      // Update request status to 'responded'
      await storage.updateEmergencyRequestStatus(requestId, 'responded');

      res.json(response);
    } catch (error) {
      console.error("Error responding to emergency:", error);
      res.status(500).json({ message: "Failed to respond to emergency" });
    }
  });

  // Map data endpoints
  app.get('/api/map/volunteers', async (req, res) => {
    try {
      const volunteers = await storage.getActiveVolunteers();
      // Filter out sensitive data
      const publicData = volunteers.map(v => ({
        id: v.id,
        lat: v.currentLat,
        lng: v.currentLng,
        name: v.user.name,
      }));
      res.json(publicData);
    } catch (error) {
      console.error("Error fetching volunteer locations:", error);
      res.status(500).json({ message: "Failed to fetch volunteer locations" });
    }
  });

  // User profile update
  app.put('/api/user/profile', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const { phone, role } = req.body;

      const phoneRegex = /^(\+91[\-\s]?)?[0]?(91)?[789]\d{9}$/;
      if (phone && !phoneRegex.test(phone)) {
        return res.status(400).json({ message: "Invalid Indian phone number" });
      }

      const updatedUser = await storage.upsertUser({
        ...user,
        phone: phone || user.phone,
        role: role || user.role,
      });

      // If user is becoming a volunteer, create volunteer status
      if (role === 'volunteer' && user.role !== 'volunteer') {
        await storage.upsertVolunteerStatus({
          userId: user.id,
          isActive: false,
        });
      }

      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  const httpServer = createServer(app);

  // TODO: Setup WebSocket for real-time updates (temporarily disabled due to conflict with Vite HMR)
  // const wss = new WebSocketServer({ server: httpServer });

  // wss.on('connection', (ws) => {
  //   console.log('Client connected to WebSocket');
  //   
  //   ws.on('message', (message) => {
  //     try {
  //       const data = JSON.parse(message.toString());
  //       console.log('Received:', data);
  //       
  //       // Echo back for now - in production, this would handle real-time updates
  //       ws.send(JSON.stringify({ type: 'ack', data }));
  //     } catch (error) {
  //       console.error('WebSocket message error:', error);
  //     }
  //   });
  //   
  //   ws.on('close', () => {
  //     console.log('Client disconnected from WebSocket');
  //   });
  // });

  return httpServer;
}
