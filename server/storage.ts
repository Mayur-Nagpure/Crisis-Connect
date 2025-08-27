import {
  users,
  volunteerStatus,
  emergencyRequests,
  emergencyResponses,
  type User,
  type UpsertUser,
  type InsertUser,
  type VolunteerStatus,
  type InsertVolunteerStatus,
  type EmergencyRequest,
  type InsertEmergencyRequest,
  type EmergencyResponse,
  type InsertEmergencyResponse,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  createUser(user: InsertUser): Promise<User>;

  updateUserRole(userId: string, role: string): Promise<void>;

  // Volunteer operations
  getVolunteerStatus(userId: string): Promise<VolunteerStatus | undefined>;
  upsertVolunteerStatus(status: InsertVolunteerStatus): Promise<VolunteerStatus>;
  getActiveVolunteers(): Promise<(VolunteerStatus & { user: User })[]>;
  getVolunteersNearLocation(lat: number, lng: number, radiusKm: number): Promise<(VolunteerStatus & { user: User })[]>;

  // Emergency request operations
  createEmergencyRequest(request: InsertEmergencyRequest): Promise<EmergencyRequest>;
  getEmergencyRequest(id: string): Promise<EmergencyRequest | undefined>;
  getActiveEmergencyRequests(): Promise<EmergencyRequest[]>;
  getEmergencyRequestsNearVolunteer(volunteerId: string, radiusKm: number): Promise<EmergencyRequest[]>;
  updateEmergencyRequestStatus(id: string, status: 'active' | 'responded' | 'resolved' | 'cancelled'): Promise<void>;

  // Emergency response operations
  createEmergencyResponse(response: InsertEmergencyResponse): Promise<EmergencyResponse>;
  getEmergencyResponsesByRequest(requestId: string): Promise<(EmergencyResponse & { volunteer: User })[]>;
  getEmergencyResponsesByVolunteer(volunteerId: string): Promise<(EmergencyResponse & { request: EmergencyRequest })[]>;

  // Statistics
  getStats(): Promise<{
    activeVolunteers: number;
    resolvedRequests: number;
    activeRequests: number;
    avgResponseTime: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async updateUserRole(userId: string, role: string): Promise<void> {
  await db
    .update(users)
    .set({ role })
    .where(eq(users.id, userId));
}



  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.email,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async createUser(userData: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .returning();
    return user;
  }

  async getVolunteerStatus(userId: string): Promise<VolunteerStatus | undefined> {
    const [status] = await db
      .select()
      .from(volunteerStatus)
      .where(eq(volunteerStatus.userId, userId));
    return status;
  }

  async upsertVolunteerStatus(statusData: InsertVolunteerStatus): Promise<VolunteerStatus> {
    const [status] = await db
      .insert(volunteerStatus)
      .values({
        ...statusData,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: volunteerStatus.userId,
        set: {
          ...statusData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return status;
  }

  async getActiveVolunteers(): Promise<(VolunteerStatus & { user: User })[]> {
    const results = await db
      .select()
      .from(volunteerStatus)
      .innerJoin(users, eq(volunteerStatus.userId, users.id))
      .where(eq(volunteerStatus.isActive, true));

    return results.map(result => ({
      ...result.volunteer_status,
      user: result.users,
    }));
  }

  async getVolunteersNearLocation(lat: number, lng: number, radiusKm: number): Promise<(VolunteerStatus & { user: User })[]> {
    // Using Haversine formula for distance calculation
    const results = await db
      .select()
      .from(volunteerStatus)
      .innerJoin(users, eq(volunteerStatus.userId, users.id))
      .where(
        and(
          eq(volunteerStatus.isActive, true),
          sql`(6371 * acos(cos(radians(${lat})) * cos(radians(CAST(${volunteerStatus.currentLat} AS FLOAT))) * cos(radians(CAST(${volunteerStatus.currentLng} AS FLOAT)) - radians(${lng})) + sin(radians(${lat})) * sin(radians(CAST(${volunteerStatus.currentLat} AS FLOAT))))) <= ${radiusKm}`
        )
      );

    return results.map(result => ({
      ...result.volunteer_status,
      user: result.users,
    }));
  }

  async createEmergencyRequest(requestData: InsertEmergencyRequest): Promise<EmergencyRequest> {
    const [request] = await db
      .insert(emergencyRequests)
      .values(requestData)
      .returning();
    return request;
  }

  async getEmergencyRequest(id: string): Promise<EmergencyRequest | undefined> {
    const [request] = await db
      .select()
      .from(emergencyRequests)
      .where(eq(emergencyRequests.id, id));
    return request;
  }

  async getActiveEmergencyRequests(): Promise<EmergencyRequest[]> {
    return await db
      .select()
      .from(emergencyRequests)
      .where(eq(emergencyRequests.status, 'active'))
      .orderBy(desc(emergencyRequests.createdAt));
  }

  async getEmergencyRequestsNearVolunteer(volunteerId: string, radiusKm: number): Promise<EmergencyRequest[]> {
    // First get volunteer's location
    const volunteer = await this.getVolunteerStatus(volunteerId);
    if (!volunteer || !volunteer.currentLat || !volunteer.currentLng) {
      return [];
    }

    const lat = parseFloat(volunteer.currentLat);
    const lng = parseFloat(volunteer.currentLng);

    return await db
      .select()
      .from(emergencyRequests)
      .where(
        and(
          eq(emergencyRequests.status, 'active'),
          sql`(6371 * acos(cos(radians(${lat})) * cos(radians(CAST(${emergencyRequests.latitude} AS FLOAT))) * cos(radians(CAST(${emergencyRequests.longitude} AS FLOAT)) - radians(${lng})) + sin(radians(${lat})) * sin(radians(CAST(${emergencyRequests.latitude} AS FLOAT))))) <= ${radiusKm}`
        )
      )
      .orderBy(desc(emergencyRequests.createdAt));
  }

  async updateEmergencyRequestStatus(id: string, status: 'active' | 'responded' | 'resolved' | 'cancelled'): Promise<void> {
    await db
      .update(emergencyRequests)
      .set({ status, updatedAt: new Date() })
      .where(eq(emergencyRequests.id, id));
  }

  async createEmergencyResponse(responseData: InsertEmergencyResponse): Promise<EmergencyResponse> {
    const [response] = await db
      .insert(emergencyResponses)
      .values(responseData)
      .returning();
    return response;
  }

  async getEmergencyResponsesByRequest(requestId: string): Promise<(EmergencyResponse & { volunteer: User })[]> {
    const results = await db
      .select()
      .from(emergencyResponses)
      .innerJoin(users, eq(emergencyResponses.volunteerId, users.id))
      .where(eq(emergencyResponses.requestId, requestId));

    return results.map(result => ({
      ...result.emergency_responses,
      volunteer: result.users,
    }));
  }

  async getEmergencyResponsesByVolunteer(volunteerId: string): Promise<(EmergencyResponse & { request: EmergencyRequest })[]> {
    const results = await db
      .select()
      .from(emergencyResponses)
      .innerJoin(emergencyRequests, eq(emergencyResponses.requestId, emergencyRequests.id))
      .where(eq(emergencyResponses.volunteerId, volunteerId))
      .orderBy(desc(emergencyResponses.createdAt));

    return results.map(result => ({
      ...result.emergency_responses,
      request: result.emergency_requests,
    }));
  }

  async getStats(): Promise<{
    activeVolunteers: number;
    resolvedRequests: number;
    activeRequests: number;
    avgResponseTime: number;
  }> {
    const [activeVolunteersResult] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(volunteerStatus)
      .where(eq(volunteerStatus.isActive, true));

    const [resolvedRequestsResult] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(emergencyRequests)
      .where(eq(emergencyRequests.status, 'resolved'));

    const [activeRequestsResult] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(emergencyRequests)
      .where(eq(emergencyRequests.status, 'active'));

    return {
      activeVolunteers: Number(activeVolunteersResult.count) || 0,
      resolvedRequests: Number(resolvedRequestsResult.count) || 0,
      activeRequests: Number(activeRequestsResult.count) || 0,
      avgResponseTime: 4.2, // This would need more complex calculation in real app
    };
  }
}

export const storage = new DatabaseStorage();
