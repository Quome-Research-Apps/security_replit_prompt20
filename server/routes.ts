import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { storage } from "./storage";
import { seedDatabase } from "./seed";
import { runDegreeAudit, getAuditData } from "./audit-engine";
import { z } from "zod";

// Validation schemas
const addCompletedCourseSchema = z.object({
  courseId: z.string().min(1),
  grade: z.string().min(1),
  semester: z.enum(["Fall", "Spring", "Summer"]),
  year: z.number().int().min(2000).max(2100),
});

const addPlannedCourseSchema = z.object({
  courseId: z.string().min(1),
  semester: z.enum(["Fall", "Spring", "Summer"]),
  year: z.number().int().min(2000).max(2100),
});

const updatePlannedCourseSchema = z.object({
  semester: z.enum(["Fall", "Spring", "Summer"]),
  year: z.number().int().min(2000).max(2100),
});

const updateProfileSchema = z.object({
  majorId: z.string().nullable().optional(),
  minorId: z.string().nullable().optional(),
  expectedGraduationYear: z.number().int().nullable().optional(),
  expectedGraduationSemester: z.enum(["Fall", "Spring", "Summer"]).nullable().optional(),
  startYear: z.number().int().nullable().optional(),
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup authentication first
  await setupAuth(app);
  registerAuthRoutes(app);

  // Seed database with initial data
  try {
    await seedDatabase();
  } catch (error) {
    console.error("Error seeding database:", error);
  }

  // Helper to get user ID from request
  const getUserId = (req: any): string => {
    return req.user?.claims?.sub;
  };

  // Helper to get or create student profile
  const getOrCreateProfile = async (userId: string) => {
    let profile = await storage.getStudentProfile(userId);
    if (!profile) {
      profile = await storage.createOrUpdateStudentProfile(userId, {});
    }
    return profile;
  };

  // Public routes
  app.get("/api/courses", async (req, res) => {
    try {
      const courses = await storage.getCourses();
      res.json(courses);
    } catch (error) {
      console.error("Error fetching courses:", error);
      res.status(500).json({ message: "Failed to fetch courses" });
    }
  });

  app.get("/api/degree-programs", async (req, res) => {
    try {
      const programs = await storage.getDegreePrograms();
      res.json(programs);
    } catch (error) {
      console.error("Error fetching degree programs:", error);
      res.status(500).json({ message: "Failed to fetch degree programs" });
    }
  });

  // Protected routes - Student Profile
  app.get("/api/student/profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const profile = await getOrCreateProfile(userId);
      
      // Include major and minor data
      let major = null;
      let minor = null;
      if (profile.majorId) {
        major = await storage.getDegreeProgram(profile.majorId);
      }
      if (profile.minorId) {
        minor = await storage.getDegreeProgram(profile.minorId);
      }
      
      res.json({ ...profile, major, minor });
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  app.patch("/api/student/profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      
      // Validate request body
      const result = updateProfileSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid request data", errors: result.error.errors });
      }
      
      const { majorId, minorId, expectedGraduationYear, expectedGraduationSemester, startYear } = result.data;
      
      const profile = await storage.createOrUpdateStudentProfile(userId, {
        majorId: majorId === "none" ? null : majorId,
        minorId: minorId === "none" ? null : minorId,
        expectedGraduationYear,
        expectedGraduationSemester,
        startYear,
      });
      
      res.json(profile);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Completed Courses
  app.get("/api/student/completed-courses", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const profile = await getOrCreateProfile(userId);
      const courses = await storage.getCompletedCourses(profile.id);
      res.json(courses);
    } catch (error) {
      console.error("Error fetching completed courses:", error);
      res.status(500).json({ message: "Failed to fetch completed courses" });
    }
  });

  app.get("/api/student/completed-course-ids", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const profile = await getOrCreateProfile(userId);
      const ids = await storage.getCompletedCourseIds(profile.id);
      res.json(ids);
    } catch (error) {
      console.error("Error fetching completed course IDs:", error);
      res.status(500).json({ message: "Failed to fetch completed course IDs" });
    }
  });

  app.post("/api/student/completed-courses", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const profile = await getOrCreateProfile(userId);
      
      // Validate request body
      const result = addCompletedCourseSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid request data", errors: result.error.errors });
      }
      
      const { courseId, grade, semester, year } = result.data;
      
      const course = await storage.getCourse(courseId);
      if (!course) {
        return res.status(404).json({ message: "Course not found" });
      }

      const completed = await storage.addCompletedCourse({
        studentProfileId: profile.id,
        courseId,
        grade,
        semester,
        year,
        credits: course.credits,
      });
      
      res.json(completed);
    } catch (error) {
      console.error("Error adding completed course:", error);
      res.status(500).json({ message: "Failed to add completed course" });
    }
  });

  app.delete("/api/student/completed-courses/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const profile = await getOrCreateProfile(userId);
      
      // Verify ownership
      const courseRecord = await storage.getCompletedCourseById(req.params.id);
      if (!courseRecord) {
        return res.status(404).json({ message: "Course not found" });
      }
      if (courseRecord.studentProfileId !== profile.id) {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      await storage.deleteCompletedCourse(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting completed course:", error);
      res.status(500).json({ message: "Failed to delete completed course" });
    }
  });

  // Planned Courses
  app.get("/api/student/planned-courses", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const profile = await getOrCreateProfile(userId);
      const courses = await storage.getPlannedCourses(profile.id);
      res.json(courses);
    } catch (error) {
      console.error("Error fetching planned courses:", error);
      res.status(500).json({ message: "Failed to fetch planned courses" });
    }
  });

  app.post("/api/student/planned-courses", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const profile = await getOrCreateProfile(userId);
      
      // Validate request body
      const result = addPlannedCourseSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid request data", errors: result.error.errors });
      }
      
      const { courseId, semester, year } = result.data;
      
      const course = await storage.getCourse(courseId);
      if (!course) {
        return res.status(404).json({ message: "Course not found" });
      }

      const planned = await storage.addPlannedCourse({
        studentProfileId: profile.id,
        courseId,
        semester,
        year,
        credits: course.credits,
      });
      
      res.json(planned);
    } catch (error) {
      console.error("Error adding planned course:", error);
      res.status(500).json({ message: "Failed to add planned course" });
    }
  });

  app.patch("/api/student/planned-courses/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const profile = await getOrCreateProfile(userId);
      
      // Verify ownership
      const courseRecord = await storage.getPlannedCourseById(req.params.id);
      if (!courseRecord) {
        return res.status(404).json({ message: "Course not found" });
      }
      if (courseRecord.studentProfileId !== profile.id) {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      // Validate request body
      const result = updatePlannedCourseSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid request data", errors: result.error.errors });
      }
      
      const { semester, year } = result.data;
      const updated = await storage.updatePlannedCourse(req.params.id, { semester, year });
      res.json(updated);
    } catch (error) {
      console.error("Error updating planned course:", error);
      res.status(500).json({ message: "Failed to update planned course" });
    }
  });

  app.delete("/api/student/planned-courses/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const profile = await getOrCreateProfile(userId);
      
      // Verify ownership
      const courseRecord = await storage.getPlannedCourseById(req.params.id);
      if (!courseRecord) {
        return res.status(404).json({ message: "Course not found" });
      }
      if (courseRecord.studentProfileId !== profile.id) {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      await storage.deletePlannedCourse(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting planned course:", error);
      res.status(500).json({ message: "Failed to delete planned course" });
    }
  });

  // Student Stats
  app.get("/api/student/stats", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const profile = await getOrCreateProfile(userId);
      const completed = await storage.getCompletedCourses(profile.id);
      const planned = await storage.getPlannedCourses(profile.id);
      
      // Calculate current semester credits
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      let currentSemester = "Spring";
      if (currentMonth >= 5 && currentMonth < 8) currentSemester = "Summer";
      else if (currentMonth >= 8) currentSemester = "Fall";
      
      const currentSemesterCredits = planned
        .filter(p => p.semester === currentSemester && p.year === currentYear)
        .reduce((sum, p) => sum + p.credits, 0);
      
      res.json({
        completedCourses: completed.length,
        plannedCourses: planned.length,
        currentSemesterCredits,
      });
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Degree Audit
  app.get("/api/student/audit", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const audit = await getAuditData(userId);
      
      if (!audit) {
        return res.json(null);
      }
      
      res.json(audit);
    } catch (error) {
      console.error("Error fetching audit:", error);
      res.status(500).json({ message: "Failed to fetch audit" });
    }
  });

  app.post("/api/student/audit/run", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const audit = await runDegreeAudit(userId);
      
      if (!audit) {
        return res.status(400).json({ message: "No major selected. Please set up your profile first." });
      }
      
      res.json(audit);
    } catch (error) {
      console.error("Error running audit:", error);
      res.status(500).json({ message: "Failed to run audit" });
    }
  });

  return httpServer;
}
