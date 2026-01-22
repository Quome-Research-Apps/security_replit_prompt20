import { storage } from "./storage";
import { gradePoints, type AuditResultData, type RequirementStatus, type Course, type CompletedCourse, type PlannedCourse } from "@shared/schema";

type CompletedCourseWithDetails = CompletedCourse & { course: Course };
type PlannedCourseWithDetails = PlannedCourse & { course: Course };

export async function runDegreeAudit(userId: string): Promise<AuditResultData | null> {
  const profile = await storage.getStudentProfile(userId);
  if (!profile || !profile.majorId) {
    return null;
  }

  const program = await storage.getDegreeProgram(profile.majorId);
  if (!program) {
    return null;
  }

  const requirements = await storage.getRequirementsByProgram(profile.majorId);
  const completedCourses = await storage.getCompletedCourses(profile.id);
  const plannedCourses = await storage.getPlannedCourses(profile.id);

  // Get course IDs that are part of the major program for major GPA calculation
  const majorCourseIds = await storage.getCourseIdsByProgram(profile.majorId);
  const majorCourseIdSet = new Set(majorCourseIds);

  const requirementStatuses: RequirementStatus[] = [];

  for (const req of requirements) {
    const reqCourses = await storage.getCoursesByRequirement(req.id);
    let creditsCompleted = 0;
    let creditsPlanned = 0;

    const courseStatuses = reqCourses.map(rc => {
      let status: 'completed' | 'planned' | 'available' = 'available';
      let grade: string | undefined;

      const completedCourse = completedCourses.find(c => c.courseId === rc.courseId);
      const plannedCourse = plannedCourses.find(p => p.courseId === rc.courseId);

      if (completedCourse) {
        status = 'completed';
        grade = completedCourse.grade || undefined;
        creditsCompleted += rc.course.credits;
      } else if (plannedCourse) {
        status = 'planned';
        creditsPlanned += rc.course.credits;
      }

      return {
        course: rc.course,
        status,
        grade,
      };
    });

    let status: 'met' | 'in_progress' | 'not_started';
    if (creditsCompleted >= req.creditsRequired) {
      status = 'met';
    } else if (creditsCompleted > 0 || creditsPlanned > 0) {
      status = 'in_progress';
    } else {
      status = 'not_started';
    }

    requirementStatuses.push({
      id: req.id,
      name: req.name,
      type: req.type,
      creditsRequired: req.creditsRequired,
      creditsCompleted,
      creditsPlanned,
      status,
      courses: courseStatuses,
    });
  }

  // Calculate GPAs with proper major GPA filtering
  const { cumulativeGpa, majorGpa } = calculateGPAs(completedCourses, majorCourseIdSet);

  // Calculate totals
  const totalCreditsCompleted = completedCourses.reduce((sum, c) => sum + c.credits, 0);
  const totalCreditsPlanned = plannedCourses.reduce((sum, p) => sum + p.credits, 0);
  const totalCreditsRequired = program.totalCreditsRequired;

  const overallProgress = Math.min(100, ((totalCreditsCompleted + totalCreditsPlanned) / totalCreditsRequired) * 100);

  // Save audit result
  await storage.saveAuditResult(
    profile.id,
    { requirements: requirementStatuses },
    cumulativeGpa,
    majorGpa,
    totalCreditsCompleted,
    totalCreditsPlanned
  );

  return {
    requirements: requirementStatuses,
    cumulativeGpa,
    majorGpa,
    totalCreditsRequired,
    totalCreditsCompleted,
    totalCreditsPlanned,
    overallProgress,
  };
}

function calculateGPAs(completedCourses: CompletedCourseWithDetails[], majorCourseIds: Set<string>): { cumulativeGpa: number; majorGpa: number } {
  if (completedCourses.length === 0) {
    return { cumulativeGpa: 0, majorGpa: 0 };
  }

  let totalPoints = 0;
  let totalCredits = 0;
  let majorPoints = 0;
  let majorCredits = 0;

  for (const cc of completedCourses) {
    const grade = cc.grade;
    if (!grade || !(grade in gradePoints)) continue;

    const points = gradePoints[grade];
    const credits = cc.credits;

    totalPoints += points * credits;
    totalCredits += credits;

    // Only include in major GPA if the course is part of the major program
    if (majorCourseIds.has(cc.courseId)) {
      majorPoints += points * credits;
      majorCredits += credits;
    }
  }

  const cumulativeGpa = totalCredits > 0 ? totalPoints / totalCredits : 0;
  const majorGpa = majorCredits > 0 ? majorPoints / majorCredits : cumulativeGpa;

  return { cumulativeGpa, majorGpa };
}

export async function getAuditData(userId: string): Promise<AuditResultData | null> {
  const profile = await storage.getStudentProfile(userId);
  if (!profile || !profile.majorId) {
    return null;
  }

  // Run a fresh audit
  return runDegreeAudit(userId);
}
