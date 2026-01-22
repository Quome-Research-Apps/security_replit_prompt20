import { useState, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Plus, Calendar, GripVertical, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import type { Course, PlannedCourse, SemesterPlan } from "@shared/schema";

const semesters = ["Fall", "Spring", "Summer"];
const currentYear = new Date().getFullYear();
const futureYears = Array.from({ length: 6 }, (_, i) => currentYear + i);

type PlannedCourseWithDetails = PlannedCourse & { course: Course };

export default function PlannerPage() {
  const { toast } = useToast();
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedSemester, setSelectedSemester] = useState<string>("");
  const [selectedYear, setSelectedYear] = useState<string>("");
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [draggedCourse, setDraggedCourse] = useState<PlannedCourseWithDetails | null>(null);

  const { data: plannedCourses, isLoading } = useQuery<PlannedCourseWithDetails[]>({
    queryKey: ["/api/student/planned-courses"],
  });

  const { data: courses } = useQuery<Course[]>({
    queryKey: ["/api/courses"],
  });

  const { data: completedCourseIds } = useQuery<string[]>({
    queryKey: ["/api/student/completed-course-ids"],
  });

  const addCourseMutation = useMutation({
    mutationFn: async (data: { courseId: string; semester: string; year: number }) => {
      return apiRequest("POST", "/api/student/planned-courses", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student/planned-courses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/student/audit"] });
      queryClient.invalidateQueries({ queryKey: ["/api/student/stats"] });
      setAddDialogOpen(false);
      resetForm();
      toast({ title: "Course added", description: "The course has been added to your plan." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add course.", variant: "destructive" });
    },
  });

  const deleteCourseMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/student/planned-courses/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student/planned-courses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/student/audit"] });
      queryClient.invalidateQueries({ queryKey: ["/api/student/stats"] });
      toast({ title: "Course removed", description: "The course has been removed from your plan." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to remove course.", variant: "destructive" });
    },
  });

  const moveCourseMutation = useMutation({
    mutationFn: async (data: { id: string; semester: string; year: number }) => {
      return apiRequest("PATCH", `/api/student/planned-courses/${data.id}`, {
        semester: data.semester,
        year: data.year,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student/planned-courses"] });
      toast({ title: "Course moved", description: "The course has been moved to the new semester." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to move course.", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setSelectedCourse("");
    setSelectedSemester("");
    setSelectedYear("");
  };

  const handleAddCourse = () => {
    if (!selectedCourse || !selectedSemester || !selectedYear) {
      toast({ title: "Missing fields", description: "Please fill in all fields.", variant: "destructive" });
      return;
    }
    addCourseMutation.mutate({
      courseId: selectedCourse,
      semester: selectedSemester,
      year: parseInt(selectedYear),
    });
  };

  const semesterPlans: SemesterPlan[] = [];
  const semesterOrder = { Spring: 0, Summer: 1, Fall: 2 };
  
  plannedCourses?.forEach((pc) => {
    const existing = semesterPlans.find((sp) => sp.semester === pc.semester && sp.year === pc.year);
    if (existing) {
      existing.courses.push(pc);
      existing.totalCredits += pc.credits;
    } else {
      semesterPlans.push({
        semester: pc.semester,
        year: pc.year,
        courses: [pc],
        totalCredits: pc.credits,
      });
    }
  });

  semesterPlans.sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    return (semesterOrder[a.semester as keyof typeof semesterOrder] || 0) - 
           (semesterOrder[b.semester as keyof typeof semesterOrder] || 0);
  });

  const availableCourses = courses?.filter(
    (c) => !completedCourseIds?.includes(c.id) && 
           !plannedCourses?.some((pc) => pc.courseId === c.id)
  );

  const handleDragStart = (e: React.DragEvent, course: PlannedCourseWithDetails) => {
    setDraggedCourse(course);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e: React.DragEvent, semester: string, year: number) => {
    e.preventDefault();
    if (draggedCourse && (draggedCourse.semester !== semester || draggedCourse.year !== year)) {
      moveCourseMutation.mutate({ id: draggedCourse.id, semester, year });
    }
    setDraggedCourse(null);
  };

  const allSemesters: { semester: string; year: number }[] = [];
  for (let year = currentYear; year <= currentYear + 4; year++) {
    for (const sem of ["Spring", "Summer", "Fall"]) {
      if (year === currentYear && sem === "Spring" && new Date().getMonth() > 5) continue;
      allSemesters.push({ semester: sem, year });
    }
  }

  if (isLoading) {
    return <PlannerSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Semester Planner</h1>
          <p className="text-muted-foreground">
            Plan your future semesters by adding courses. Drag and drop to reorganize.
          </p>
        </div>
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="button-add-planned-course">
              <Plus className="w-4 h-4" />
              Add Course
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Course to Plan</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Course</Label>
                <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                  <SelectTrigger data-testid="select-planned-course">
                    <SelectValue placeholder="Select a course" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableCourses?.map((course) => (
                      <SelectItem key={course.id} value={course.id}>
                        {course.code} - {course.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Semester</Label>
                  <Select value={selectedSemester} onValueChange={setSelectedSemester}>
                    <SelectTrigger data-testid="select-planned-semester">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      {semesters.map((sem) => (
                        <SelectItem key={sem} value={sem}>
                          {sem}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Year</Label>
                  <Select value={selectedYear} onValueChange={setSelectedYear}>
                    <SelectTrigger data-testid="select-planned-year">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      {futureYears.map((year) => (
                        <SelectItem key={year} value={year.toString()}>
                          {year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button 
                onClick={handleAddCourse} 
                disabled={addCourseMutation.isPending}
                className="w-full"
                data-testid="button-submit-planned-course"
              >
                {addCourseMutation.isPending ? "Adding..." : "Add to Plan"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {semesterPlans.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <Calendar className="w-8 h-8 text-muted-foreground" />
            </div>
            <h2 className="text-lg font-semibold mb-2">No Planned Courses</h2>
            <p className="text-muted-foreground mb-4">
              Start planning your future semesters by adding courses.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {allSemesters.slice(0, 9).map(({ semester, year }) => {
            const plan = semesterPlans.find((sp) => sp.semester === semester && sp.year === year);
            return (
              <Card
                key={`${semester}-${year}`}
                className={`${draggedCourse ? "border-dashed" : ""}`}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, semester, year)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">{semester} {year}</CardTitle>
                    <Badge variant="secondary" size="sm">
                      {plan?.totalCredits || 0} credits
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  {plan?.courses.length ? (
                    <div className="space-y-2">
                      {plan.courses.map((pc) => (
                        <div
                          key={pc.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, pc)}
                          className="flex items-center gap-2 p-2 rounded-md bg-muted/50 cursor-grab active:cursor-grabbing group"
                          data-testid={`planned-course-${pc.id}`}
                        >
                          <GripVertical className="w-4 h-4 text-muted-foreground shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{pc.course.code}</p>
                            <p className="text-xs text-muted-foreground truncate">{pc.course.name}</p>
                          </div>
                          <Badge variant="outline" size="sm" className="shrink-0">
                            {pc.credits}cr
                          </Badge>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => deleteCourseMutation.mutate(pc.id)}
                            data-testid={`button-delete-planned-${pc.id}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-6 text-center text-sm text-muted-foreground border-2 border-dashed rounded-md">
                      Drop courses here
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PlannerSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-10 w-32" />
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {[...Array(6)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-5 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
