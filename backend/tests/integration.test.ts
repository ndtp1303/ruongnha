import { describe, test, expect } from "bun:test";
import { api, authenticatedApi, signUpTestUser, expectStatus, connectWebSocket, connectAuthenticatedWebSocket, waitForMessage } from "./helpers";

describe("API Integration Tests", () => {
  // Shared state for chaining tests
  let userId: string;
  let expertId: string;
  let contactRequestId: string;
  let consultationId: string;
  let expertAuthToken: string;
  let expertUserId: string;

  // ============================================================================
  // Users API Tests
  // ============================================================================

  describe("Users API", () => {
    test("Create a user", async () => {
      const res = await api("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Test Farmer",
          email: "farmer@test.com",
          phone: "1234567890",
        }),
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.id).toBeDefined();
      expect(data.name).toBe("Test Farmer");
      expect(data.email).toBe("farmer@test.com");
      userId = data.id;
    });

    test("Create user without required name field should fail", async () => {
      const res = await api("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "invalid@test.com",
        }),
      });
      await expectStatus(res, 400);
    });

    test("Get user by ID", async () => {
      const res = await api(`/api/users/${userId}`, {
        method: "GET",
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.id).toBe(userId);
      expect(data.name).toBe("Test Farmer");
    });

    test("Get nonexistent user returns 404", async () => {
      const res = await api("/api/users/00000000-0000-0000-0000-000000000000", {
        method: "GET",
      });
      await expectStatus(res, 404);
    });

    test("Update user", async () => {
      const res = await api(`/api/users/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Updated Farmer",
          phone: "9876543210",
        }),
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.name).toBe("Updated Farmer");
      expect(data.phone).toBe("9876543210");
    });

    test("Update nonexistent user returns 404", async () => {
      const res = await api("/api/users/00000000-0000-0000-0000-000000000000", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Test" }),
      });
      await expectStatus(res, 404);
    });
  });

  // ============================================================================
  // Farmer Profiles API Tests
  // ============================================================================

  describe("Farmer Profiles API", () => {
    test("Create a farmer profile", async () => {
      const res = await api("/api/farmer-profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          province: "Punjab",
          district: "Lahore",
          area: "10 acres",
          salinity: "low",
          soilType: "loamy",
          waterSource: "tube well",
          crops: ["wheat", "rice"],
          productionModel: "organic",
          seasonsPerYear: 2,
          avgYield: "50 tons",
          notes: "Sustainable farming",
        }),
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.id).toBeDefined();
      expect(data.userId).toBe(userId);
      expect(data.province).toBe("Punjab");
    });

    test("Create farmer profile without required userId should fail", async () => {
      const res = await api("/api/farmer-profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          province: "Punjab",
        }),
      });
      await expectStatus(res, 400);
    });

    test("Get farmer profile by userId", async () => {
      const res = await api(`/api/farmer-profiles/${userId}`, {
        method: "GET",
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.userId).toBe(userId);
      expect(data.province).toBe("Punjab");
    });

    test("Get nonexistent farmer profile returns 404", async () => {
      const res = await api("/api/farmer-profiles/00000000-0000-0000-0000-000000000000", {
        method: "GET",
      });
      await expectStatus(res, 404);
    });

    test("Update farmer profile", async () => {
      const res = await api(`/api/farmer-profiles/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          area: "15 acres",
          salinity: "medium",
          seasonsPerYear: 3,
        }),
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.area).toBe("15 acres");
      expect(data.salinity).toBe("medium");
      expect(data.seasonsPerYear).toBe(3);
    });

    test("Update nonexistent farmer profile returns 404", async () => {
      const res = await api("/api/farmer-profiles/00000000-0000-0000-0000-000000000000", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ area: "20 acres" }),
      });
      await expectStatus(res, 404);
    });
  });

  // ============================================================================
  // Experts API Tests
  // ============================================================================

  describe("Experts API", () => {
    test("Seed experts database", async () => {
      const res = await api("/api/experts/seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.count).toBeGreaterThan(0);
      expect(Array.isArray(data.experts)).toBe(true);
    });

    test("Create an expert", async () => {
      const res = await api("/api/experts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Dr. Ahmad",
          email: "ahmad@expert.com",
          phone: "9876543210",
          specialty: "Soil Science",
          bio: "Expert in soil management",
          experienceYears: 15,
          location: "Lahore",
          pricePerSession: 500,
        }),
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.id).toBeDefined();
      expect(data.name).toBe("Dr. Ahmad");
      expect(data.specialty).toBe("Soil Science");
      expertId = data.id;
    });

    test("Create expert without required fields should fail", async () => {
      const res = await api("/api/experts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Incomplete Expert",
        }),
      });
      await expectStatus(res, 400);
    });

    test("Get all experts", async () => {
      const res = await api("/api/experts", {
        method: "GET",
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBeGreaterThan(0);
    });

    test("Get experts filtered by specialty", async () => {
      const res = await api("/api/experts?specialty=Soil%20Science", {
        method: "GET",
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(Array.isArray(data)).toBe(true);
    });

    test("Get expert by ID", async () => {
      const res = await api(`/api/experts/${expertId}`, {
        method: "GET",
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.id).toBe(expertId);
      expect(data.name).toBe("Dr. Ahmad");
    });

    test("Get nonexistent expert returns 404", async () => {
      const res = await api("/api/experts/00000000-0000-0000-0000-000000000000", {
        method: "GET",
      });
      await expectStatus(res, 404);
    });

    test("Expert login by email", async () => {
      const res = await api("/api/experts/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "ahmad@expert.com",
        }),
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.id).toBe(expertId);
      expect(data.email).toBe("ahmad@expert.com");
    });

    test("Expert login with nonexistent email returns 404", async () => {
      const res = await api("/api/experts/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "nonexistent@expert.com",
        }),
      });
      await expectStatus(res, 404);
    });

    test("Get expert dashboard statistics", async () => {
      const res = await api(`/api/experts/${expertId}/dashboard`, {
        method: "GET",
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.total).toBeDefined();
      expect(data.pending).toBeDefined();
      expect(data.accepted).toBeDefined();
    });

    test("Get dashboard for nonexistent expert returns 404", async () => {
      const res = await api("/api/experts/00000000-0000-0000-0000-000000000000/dashboard", {
        method: "GET",
      });
      await expectStatus(res, 404);
    });

    test("Get contact requests for expert", async () => {
      const res = await api(`/api/experts/${expertId}/contact-requests`, {
        method: "GET",
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(Array.isArray(data)).toBe(true);
    });

    test("Get contact requests for expert filtered by status", async () => {
      const res = await api(`/api/experts/${expertId}/contact-requests?status=pending`, {
        method: "GET",
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(Array.isArray(data)).toBe(true);
    });
  });

  // ============================================================================
  // Expert Auth API Tests
  // ============================================================================

  describe("Expert Auth API", () => {
    test("Sign up an expert", async () => {
      const res = await api("/api/expert-auth/sign-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "expertauth@test.com",
          password: "TestPassword123",
          name: "Expert Auth User",
        }),
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.token).toBeDefined();
      expect(data.user).toBeDefined();
      expertAuthToken = data.token;
      expertUserId = data.user.id;
    });

    test("Sign up without required email should fail", async () => {
      const res = await api("/api/expert-auth/sign-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password: "TestPassword123",
        }),
      });
      await expectStatus(res, 400);
    });

    test("Sign up without required password should fail", async () => {
      const res = await api("/api/expert-auth/sign-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "another@test.com",
        }),
      });
      await expectStatus(res, 400);
    });

    test("Sign in an expert", async () => {
      const res = await api("/api/expert-auth/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "expertauth@test.com",
          password: "TestPassword123",
        }),
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.token).toBeDefined();
      expect(data.user).toBeDefined();
    });

    test("Sign in with wrong password returns 401", async () => {
      const res = await api("/api/expert-auth/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "expertauth@test.com",
          password: "WrongPassword",
        }),
      });
      await expectStatus(res, 401);
    });

    test("Sign in with nonexistent email returns 401", async () => {
      const res = await api("/api/expert-auth/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "nonexistent@test.com",
          password: "TestPassword123",
        }),
      });
      await expectStatus(res, 401);
    });

    test("Get current authenticated expert", async () => {
      const res = await authenticatedApi("/api/expert-auth/me", expertAuthToken, {
        method: "GET",
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.user).toBeDefined();
    });

    test("Get current authenticated expert without token returns 401", async () => {
      const res = await api("/api/expert-auth/me", {
        method: "GET",
      });
      await expectStatus(res, 401);
    });
  });

  // ============================================================================
  // Contact Requests API Tests
  // ============================================================================

  describe("Contact Requests API", () => {
    test("Create a contact request", async () => {
      const res = await api("/api/contact-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          expertId,
          subject: "Soil Management Help",
          message: "I need advice on improving my soil quality",
          contactMethod: "email",
          preferredTime: "morning",
        }),
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.id).toBeDefined();
      expect(data.userId).toBe(userId);
      expect(data.expertId).toBe(expertId);
      expect(data.status).toBe("pending");
      contactRequestId = data.id;
    });

    test("Create contact request without required fields should fail", async () => {
      const res = await api("/api/contact-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          subject: "Incomplete request",
        }),
      });
      await expectStatus(res, 400);
    });

    test("Get contact requests for user", async () => {
      const res = await api(`/api/contact-requests/${userId}`, {
        method: "GET",
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(Array.isArray(data)).toBe(true);
      const foundRequest = data.find((r: any) => r.id === contactRequestId);
      expect(foundRequest).toBeDefined();
    });

    test("Update contact request status to accepted", async () => {
      const res = await api(`/api/contact-requests/${contactRequestId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "accepted",
        }),
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.status).toBe("accepted");
    });

    test("Update contact request status to completed", async () => {
      const res = await api(`/api/contact-requests/${contactRequestId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "completed",
        }),
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.status).toBe("completed");
    });

    test("Update nonexistent contact request returns 404", async () => {
      const res = await api("/api/contact-requests/00000000-0000-0000-0000-000000000000/status", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "accepted",
        }),
      });
      await expectStatus(res, 404);
    });

    test("Update contact request with invalid status should fail", async () => {
      const res = await api(`/api/contact-requests/${contactRequestId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "invalid_status",
        }),
      });
      await expectStatus(res, 400);
    });
  });

  // ============================================================================
  // Consultations API Tests
  // ============================================================================

  describe("Consultations API", () => {
    test("Create a consultation", async () => {
      const res = await api("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
        }),
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.id).toBeDefined();
      expect(data.userId).toBe(userId);
      expect(data.status).toBeDefined();
      consultationId = data.id;
    });

    test("Create consultation without required userId should fail", async () => {
      const res = await api("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      await expectStatus(res, 400);
    });

    test("Get consultations list for user", async () => {
      const res = await api(`/api/consultations/${userId}/list`, {
        method: "GET",
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(Array.isArray(data)).toBe(true);
      const foundConsultation = data.find((c: any) => c.id === consultationId);
      expect(foundConsultation).toBeDefined();
    });

    test("Get messages for consultation (empty initially)", async () => {
      const res = await api(`/api/consultations/${consultationId}/messages`, {
        method: "GET",
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(Array.isArray(data)).toBe(true);
    });

    test("Send a message to consultation", async () => {
      const res = await api(`/api/consultations/${consultationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "What crops should I grow in my area?",
        }),
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(data.id).toBeDefined();
      expect(data.consultationId).toBe(consultationId);
      expect(data.content).toBeDefined();
    });

    test("Get messages for consultation after sending message", async () => {
      const res = await api(`/api/consultations/${consultationId}/messages`, {
        method: "GET",
      });
      await expectStatus(res, 200);
      const data = await res.json();
      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBeGreaterThan(0);
    });

    test("Send message to nonexistent consultation returns 404", async () => {
      const res = await api("/api/consultations/00000000-0000-0000-0000-000000000000/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "Test message",
        }),
      });
      await expectStatus(res, 404);
    });

    test("Send message without required field should fail", async () => {
      const res = await api(`/api/consultations/${consultationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      await expectStatus(res, 400);
    });
  });
});
