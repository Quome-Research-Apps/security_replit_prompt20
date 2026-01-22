import { db } from "./db";
import { courses, degreePrograms, degreeRequirements, requirementCourses } from "@shared/schema";
import { eq } from "drizzle-orm";

export async function seedDatabase() {
  // Check if already seeded
  const existingPrograms = await db.select().from(degreePrograms);
  if (existingPrograms.length > 0) {
    console.log("Database already seeded");
    return;
  }

  console.log("Seeding database...");

  // Create CS courses
  const csCourses = [
    { code: "CS101", name: "Introduction to Computer Science", description: "Fundamental concepts of programming and computer science.", credits: 3, department: "Computer Science", isElective: false },
    { code: "CS102", name: "Data Structures", description: "Arrays, linked lists, trees, graphs, and algorithms.", credits: 3, department: "Computer Science", prerequisites: ["CS101"], isElective: false },
    { code: "CS201", name: "Algorithms", description: "Design and analysis of algorithms.", credits: 3, department: "Computer Science", prerequisites: ["CS102"], isElective: false },
    { code: "CS202", name: "Computer Architecture", description: "Hardware and software organization.", credits: 3, department: "Computer Science", isElective: false },
    { code: "CS301", name: "Operating Systems", description: "Process management, memory, and file systems.", credits: 3, department: "Computer Science", prerequisites: ["CS202"], isElective: false },
    { code: "CS302", name: "Database Systems", description: "Relational databases, SQL, and data modeling.", credits: 3, department: "Computer Science", prerequisites: ["CS102"], isElective: false },
    { code: "CS303", name: "Software Engineering", description: "Software development methodologies and practices.", credits: 3, department: "Computer Science", prerequisites: ["CS102"], isElective: false },
    { code: "CS304", name: "Computer Networks", description: "Network protocols and distributed systems.", credits: 3, department: "Computer Science", prerequisites: ["CS202"], isElective: false },
    { code: "CS401", name: "Machine Learning", description: "Supervised and unsupervised learning algorithms.", credits: 3, department: "Computer Science", prerequisites: ["CS201", "MATH201"], isElective: true },
    { code: "CS402", name: "Artificial Intelligence", description: "Search, planning, and reasoning.", credits: 3, department: "Computer Science", prerequisites: ["CS201"], isElective: true },
    { code: "CS403", name: "Computer Graphics", description: "2D and 3D graphics rendering.", credits: 3, department: "Computer Science", prerequisites: ["CS102", "MATH102"], isElective: true },
    { code: "CS404", name: "Cybersecurity", description: "Security principles and cryptography.", credits: 3, department: "Computer Science", prerequisites: ["CS304"], isElective: true },
    { code: "CS405", name: "Web Development", description: "Frontend and backend web technologies.", credits: 3, department: "Computer Science", prerequisites: ["CS102"], isElective: true },
    { code: "CS406", name: "Mobile App Development", description: "iOS and Android app development.", credits: 3, department: "Computer Science", prerequisites: ["CS102"], isElective: true },
  ];

  // Create Math courses
  const mathCourses = [
    { code: "MATH101", name: "Calculus I", description: "Limits, derivatives, and integrals.", credits: 4, department: "Mathematics", isElective: false },
    { code: "MATH102", name: "Calculus II", description: "Techniques of integration and series.", credits: 4, department: "Mathematics", prerequisites: ["MATH101"], isElective: false },
    { code: "MATH103", name: "Linear Algebra", description: "Vectors, matrices, and linear transformations.", credits: 3, department: "Mathematics", isElective: false },
    { code: "MATH201", name: "Probability and Statistics", description: "Random variables and statistical inference.", credits: 3, department: "Mathematics", prerequisites: ["MATH102"], isElective: false },
    { code: "MATH202", name: "Discrete Mathematics", description: "Logic, sets, graphs, and combinatorics.", credits: 3, department: "Mathematics", isElective: false },
  ];

  // Create General Education courses
  const genEdCourses = [
    { code: "ENG101", name: "English Composition", description: "Academic writing skills.", credits: 3, department: "English", isElective: false },
    { code: "ENG102", name: "Technical Writing", description: "Writing for technical audiences.", credits: 3, department: "English", prerequisites: ["ENG101"], isElective: false },
    { code: "PHYS101", name: "Physics I", description: "Mechanics and thermodynamics.", credits: 4, department: "Physics", isElective: false },
    { code: "PHYS102", name: "Physics II", description: "Electricity and magnetism.", credits: 4, department: "Physics", prerequisites: ["PHYS101"], isElective: false },
    { code: "COMM101", name: "Public Speaking", description: "Oral communication skills.", credits: 3, department: "Communications", isElective: false },
    { code: "PHIL101", name: "Ethics", description: "Ethical theories and applications.", credits: 3, department: "Philosophy", isElective: false },
  ];

  // Insert all courses
  const allCourses = [...csCourses, ...mathCourses, ...genEdCourses];
  const insertedCourses = await db.insert(courses).values(allCourses).returning();
  const courseMap = new Map(insertedCourses.map(c => [c.code, c]));

  // Create B.S. Computer Science degree program
  const [csProgram] = await db.insert(degreePrograms).values({
    name: "B.S. Computer Science",
    code: "BSCS",
    department: "Computer Science",
    totalCreditsRequired: 120,
    description: "A comprehensive program covering computer science fundamentals and advanced topics.",
  }).returning();

  // Create B.S. Mathematics degree program
  const [mathProgram] = await db.insert(degreePrograms).values({
    name: "B.S. Mathematics",
    code: "BSMATH",
    department: "Mathematics",
    totalCreditsRequired: 120,
    description: "A rigorous program in pure and applied mathematics.",
  }).returning();

  // Create requirements for CS program
  const csRequirements = [
    { name: "CS Core Courses", type: "core", creditsRequired: 24, description: "Required computer science courses" },
    { name: "CS Electives", type: "major_elective", creditsRequired: 12, description: "Advanced CS elective courses" },
    { name: "Mathematics Requirements", type: "core", creditsRequired: 17, description: "Required mathematics courses" },
    { name: "General Education", type: "general_ed", creditsRequired: 18, description: "General education requirements" },
  ];

  for (const req of csRequirements) {
    const [insertedReq] = await db.insert(degreeRequirements).values({
      ...req,
      degreeProgramId: csProgram.id,
    }).returning();

    // Add courses to requirements
    let courseCodes: string[] = [];
    if (req.name === "CS Core Courses") {
      courseCodes = ["CS101", "CS102", "CS201", "CS202", "CS301", "CS302", "CS303", "CS304"];
    } else if (req.name === "CS Electives") {
      courseCodes = ["CS401", "CS402", "CS403", "CS404", "CS405", "CS406"];
    } else if (req.name === "Mathematics Requirements") {
      courseCodes = ["MATH101", "MATH102", "MATH103", "MATH201", "MATH202"];
    } else if (req.name === "General Education") {
      courseCodes = ["ENG101", "ENG102", "PHYS101", "PHYS102", "COMM101", "PHIL101"];
    }

    for (const code of courseCodes) {
      const course = courseMap.get(code);
      if (course) {
        await db.insert(requirementCourses).values({
          requirementId: insertedReq.id,
          courseId: course.id,
        });
      }
    }
  }

  // Create requirements for Math program
  const mathRequirements = [
    { name: "Mathematics Core", type: "core", creditsRequired: 17, description: "Core mathematics courses" },
    { name: "General Education", type: "general_ed", creditsRequired: 12, description: "General education requirements" },
  ];

  for (const req of mathRequirements) {
    const [insertedReq] = await db.insert(degreeRequirements).values({
      ...req,
      degreeProgramId: mathProgram.id,
    }).returning();

    let courseCodes: string[] = [];
    if (req.name === "Mathematics Core") {
      courseCodes = ["MATH101", "MATH102", "MATH103", "MATH201", "MATH202"];
    } else if (req.name === "General Education") {
      courseCodes = ["ENG101", "ENG102", "COMM101", "PHIL101"];
    }

    for (const code of courseCodes) {
      const course = courseMap.get(code);
      if (course) {
        await db.insert(requirementCourses).values({
          requirementId: insertedReq.id,
          courseId: course.id,
        });
      }
    }
  }

  console.log("Database seeded successfully!");
}
