/**
 * Geolocation Service
 * Handles location-based features and geocoding
 */

import apiClient from "@/lib/api-client";
import { getGeolocation } from "@/lib/nativeGeolocation";
import { LocationData, User, Post, Event } from "@/types/api";

export type VerifyLocationResult = {
  distanceKm?: number;
  allowedRadiusKm?: number;
  targetSource?: string;
  alreadyVerified?: boolean;
};

export const geoService = {
  /**
   * GPS check: user must be within server-defined radius of community reference (LGA centroid / stored center).
   */
  async verifyAssignedCommunityLocation(
    communityId: string,
    body: { lat: number; lng: number; accuracyMeters: number },
  ) {
    return await apiClient.post<VerifyLocationResult>(
      `/geo/communities/${encodeURIComponent(communityId)}/verify`,
      body,
    );
  },

  /**
   * Reverse geocode coordinates to location data
   */
  async reverseGeocode(latitude: number, longitude: number) {
    return await apiClient.get<LocationData>("/geo/reverse-geocode", {
      params: { lat: latitude, lng: longitude },
    });
  },

  /**
   * Get list of all states
   */
  async getStates() {
    return await apiClient.get<string[]>("/geo/states");
  },

  /**
   * Get LGAs in a state
   */
  async getLGAs(state: string) {
    return await apiClient.get<string[]>(
      `/geo/states/${encodeURIComponent(state)}/lgas`,
    );
  },

  /**
   * Get wards in an LGA
   */
  async getWards(state: string, lga: string) {
    return await apiClient.get<string[]>(
      `/geo/states/${encodeURIComponent(state)}/lgas/${encodeURIComponent(lga)}/wards`,
    );
  },

  /**
   * Publish live GPS to the server so you appear on neighbour maps.
   */
  async updateCurrentLocation(latitude: number, longitude: number) {
    return await apiClient.put<{ currentLocation: unknown }>(
      "/auth/location/update",
      {
        type: "current",
        location: { latitude, longitude },
      },
    );
  },

  /**
   * Get nearby users
   */
  async getNearbyUsers(
    latitude: number,
    longitude: number,
    radius = 5000,
    limit = 50,
  ) {
    return await apiClient.get<User[]>("/geo/nearby/users", {
      params: { lat: latitude, lng: longitude, radius, limit },
    });
  },

  /**
   * NeyborHuud neighbours by REGISTERED HOME (same lga/state), excluding users
   * the requester already follows. Powers the Connect hub "Near me" map/list.
   */
  async getNeighbors(limit = 50) {
    return await apiClient.get<{ users: User[]; total: number }>("/geo/neighbors", {
      params: { limit },
    });
  },

  /**
   * Get nearby posts
   */
  async getNearbyPosts(
    latitude: number,
    longitude: number,
    radius = 5000,
    page = 1,
    limit = 20,
  ) {
    return await apiClient.get<Post[]>("/geo/nearby/posts", {
      params: { lat: latitude, lng: longitude, radius, page, limit },
    });
  },

  /**
   * Get nearby events
   */
  async getNearbyEvents(
    latitude: number,
    longitude: number,
    radius = 5000,
    page = 1,
    limit = 20,
  ) {
    return await apiClient.get<Event[]>("/geo/nearby/events", {
      params: { lat: latitude, lng: longitude, radius, page, limit },
    });
  },

  /**
   * Get user's current location from browser
   */
  getCurrentPosition(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      const geo = getGeolocation();
      if (!geo) {
        reject(new Error("Geolocation is not supported by your browser"));
        return;
      }

      geo.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000, // 5 minutes
      });
    });
  },

  /**
   * Watch user's location for changes
   */
  watchPosition(
    onSuccess: (position: GeolocationPosition) => void,
    onError?: (error: GeolocationPositionError) => void,
  ): number {
    const geo = getGeolocation();
    if (!geo) {
      throw new Error("Geolocation is not supported by your browser");
    }

    return geo.watchPosition(onSuccess, onError, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 300000,
    });
  },

  /**
   * Clear location watch
   */
  clearWatch(watchId: number) {
    const geo = getGeolocation();
    if (geo) {
      geo.clearWatch(watchId);
    }
  },

  /**
   * Get all auto-created Places (LGAs with registered users)
   */
  async getPlaces(state?: string, limit = 50) {
    return await apiClient.get<{
      places: Array<{
        lga: string;
        state: string;
        userCount: number;
        followerCount: number;
        isFollowing: boolean;
        sampleCoords: [number, number];
      }>;
      total: number;
    }>('/geo/places', {
      params: { ...(state ? { state } : {}), limit },
    });
  },

  /**
   * Get stats for a specific LGA Place
   */
  async getPlaceStats(lga: string, state?: string) {
    return await apiClient.get<{
      lga: string;
      state: string;
      followerCount: number;
      userCount: number;
      recentPostCount: number;
      isFollowing: boolean;
    }>(`/geo/places/${encodeURIComponent(lga)}/stats`, {
      params: { ...(state ? { state } : {}) },
    });
  },

  /**
   * NIPOST NDAPS: Resolve GPS coordinates to 11-char Digital Postcode building
   */
  async resolveNipostBuilding(lat: number, lng: number) {
    return await apiClient.get<{
      building: {
        digitalPostcode: string;
        formattedPostcode: string;
        state: string;
        lga: string;
        district: string;
        area: string;
        buildingNumber?: string;
        streetAddress?: string;
        verificationStatus: string;
      };
    }>('/geo/nipost/reverse', {
      params: { lat, lng },
    });
  },

  /**
   * NIPOST NDAPS: Lookup building by 11-char digital postcode
   */
  async lookupNipostPostcode(postcode: string) {
    return await apiClient.get<{
      building: {
        digitalPostcode: string;
        formattedPostcode: string;
        state: string;
        lga: string;
        district: string;
        area: string;
        streetAddress?: string;
      };
    }>(`/geo/nipost/lookup/${encodeURIComponent(postcode)}`);
  },

  /**
   * Verify the user's building. The server computes the proof level from
   * the evidence (live GPS, optionally matched to a NIPOST postcode).
   */
  async verifyUserBuilding(payload: {
    postcode?: string;
    latitude?: number;
    longitude?: number;
  }) {
    return await apiClient.post<{
      message: string;
      building: {
        id: string;
        maskedPostcode: string;
        streetAddress: string;
        state: string;
        lga: string;
        district: string;
        residentCount: number;
      } | null;
      /** Our own open Plus Code for the home (set when verified without NIPOST). */
      homePlusCode?: string | null;
      addressProofLevel: number;
    }>('/geo/building/verify-user', payload);
  },

  /**
   * Get authenticated user's digital Huud Passport
   */
  async getHuudPassport() {
    return await apiClient.get<{
      passport: {
        userId: string;
        userName: string;
        avatarUrl?: string;
        communityName: string;
        lga: string;
        state: string;
        maskedPostcode: string;
        addressProofLevel: number;
        addressProofLevelName: string;
        residenceTenureMonths: number;
        trustScore: number;
        verificationDate: string;
        qrPayload: string;
        qrHash: string;
      };
    }>('/geo/building/passport');
  },
};
