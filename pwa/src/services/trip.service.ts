/**
 * Trip Monitoring Service
 * Handles all Safe Trip API calls — lifecycle, location, check-ins, and history.
 */

import apiClient from "@/lib/api-client";
import type { Ride } from '@/lib/ride';

// ─── Types ────────────────────────────────────────────────────────────────────

export type TripStatus =
  | "planned"
  | "active"
  | "completed"
  | "cancelled"
  | "escalated"
  | "panic";

export interface TripLocation {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface RoutePoint {
  lat: number;
  lng: number;
}

export interface Trip {
  _id: string;
  userId: string;
  status: TripStatus;
  originText: string;
  destinationText: string;
  originLocation?: TripLocation;
  destinationLocation?: TripLocation;
  routePoints?: RoutePoint[];
  expectedArrival: string;
  checkInIntervalMinutes: number;
  notes?: string;
  escalationLevel: number;
  missedCheckIns: number;
  progressPercent: number;
  routeDeviationMeters: number;
  estimatedArrival?: string;
  lastCheckIn?: string;
  nextCheckInDue?: string;
  pausedAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  linkedSosEventId?: string;
  guardiansNotified?: string[];
  currentLocation?: TripLocation;
  lastLocationUpdate?: string;
  /** Ride Shield: the car (owner 2026-11-30). */
  ride?: Ride;
  /** Ride Shield: an open "Are you OK?" from the ride check. */
  rideCheck?: { askedAt?: string; reason?: 'long_stop' | 'off_route' };
  createdAt: string;
  updatedAt: string;
}

export interface TripListResult {
  trips: Trip[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

/** "Share my ride" public view (Ride Shield part 3). */
export type RideLinkView =
  | { ended: true; arrived: boolean; firstName: string; destinationText: string; endedAt: string | null }
  | {
      ended: false;
      firstName: string;
      originText: string;
      destinationText: string;
      expectedArrival: string;
      estimatedArrival: string | null;
      progressPercent: number;
      location: { lat: number; lng: number } | null;
      lastSeenAt: string | null;
      alert: boolean;
      ride: {
        kind: Ride['kind'];
        plate: string | null;
        bookedPlate: string | null;
        plateMatch: boolean | null;
        colour: string | null;
        model: string | null;
        driverName: string | null;
        photoUrl: string | null;
      } | null;
    };

export interface StartTripPayload {
  originText: string;
  destinationText: string;
  expectedArrival: string; // ISO date string
  checkInIntervalMinutes?: number;
  originLocation?: TripLocation;
  destinationLocation?: TripLocation;
  routePoints?: RoutePoint[];
  notes?: string;
  ride?: Ride;
}

export interface LocationUpdateResult {
  trip: Trip;
  progressPercent: number;
  routeDeviationMeters: number;
  estimatedArrival?: string;
  deviationWarning?: boolean;
  deviationAlert?: boolean;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const tripService = {
  /** Create a planned trip (not yet actively monitored) */
  async createTrip(payload: StartTripPayload) {
    return apiClient.post<{ trip: Trip }>("/safety/trips/create", payload);
  },

  /** Create + activate in one call — the standard "start a safe trip" action */
  async startTrip(payload: StartTripPayload) {
    return apiClient.post<{ trip: Trip }>("/safety/trips/start", payload);
  },

  /** Activate a planned trip — begins BullMQ check-in monitoring */
  async activateTrip(tripId: string) {
    return apiClient.post<{ trip: Trip }>(`/safety/trips/${tripId}/activate`);
  },

  /** Manual safety check-in — resets escalation ladder */
  async checkIn(tripId: string, location?: TripLocation) {
    return apiClient.post<{ trip: Trip }>(`/safety/trips/${tripId}/checkin`, location ? { location } : {});
  },

  /** Continuous GPS background ping */
  async updateLocation(
    tripId: string,
    location: TripLocation,
    prevLocation?: TripLocation & { timestamp?: string },
  ) {
    return apiClient.post<LocationUpdateResult>(`/safety/trips/${tripId}/location`, {
      location,
      prevLocation,
    });
  },

  /** Mark trip as safely completed */
  async completeTrip(tripId: string) {
    return apiClient.post<{ trip: Trip }>(`/safety/trips/${tripId}/complete`);
  },

  /** Cancel a trip */
  async cancelTrip(tripId: string, reason?: string) {
    return apiClient.post<{ trip: Trip }>(`/safety/trips/${tripId}/cancel`, reason ? { reason } : {});
  },

  /** Pause check-in monitoring (e.g. arrived at an intermediate stop) */
  async pauseTrip(tripId: string) {
    return apiClient.post<{ trip: Trip }>(`/safety/trips/${tripId}/pause`);
  },

  /** Resume check-in monitoring */
  async resumeTrip(tripId: string) {
    return apiClient.post<{ trip: Trip }>(`/safety/trips/${tripId}/resume`);
  },

  /** Ride Shield: save the car (plate seen on the car, photo). The server decides if plates match. */
  async updateRide(tripId: string, ride: Ride) {
    return apiClient.patch<{ trip: Trip }>(`/safety/trips/${tripId}/ride`, ride);
  },

  /** Ride Shield part 3: make (or reuse) the private family link. */
  async shareTrip(tripId: string) {
    return apiClient.post<{ token: string }>(`/safety/trips/${tripId}/share`, {});
  },

  async stopShareTrip(tripId: string) {
    return apiClient.delete(`/safety/trips/${tripId}/share`);
  },

  /** Ride Shield part 4: private "reckless driving" report to my guardians (never public). */
  async reportReckless(tripId: string) {
    return apiClient.post(`/safety/trips/${tripId}/reckless`, {});
  },

  /** Public: what family see from the link (no account). */
  async rideLink(token: string) {
    return apiClient.get<RideLinkView>(`/safety/ride-links/${encodeURIComponent(token)}`);
  },

  /** Get the user's current planned/active/escalated trip */
  async getActiveTrip() {
    return apiClient.get<{ trip: Trip | null }>("/safety/trips/active");
  },

  /** Paginated trip history */
  async listTrips(page = 1, limit = 20) {
    return apiClient.get<TripListResult>("/safety/trips", { params: { page, limit } });
  },

  /** Single trip details */
  async getTripById(tripId: string) {
    return apiClient.get<{ trip: Trip }>(`/safety/trips/${tripId}`);
  },

  /**
   * Guardian-side view — returns the active trip of another user,
   * verifying the caller is an accepted guardian of that user.
   */
  async getTripGuardianView(userId: string) {
    return apiClient.get<{ trip: Trip | null }>(`/safety/trips/guardian-view/${userId}`);
  },
};
