import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Plus, BookOpen, Search, Trash2 } from "lucide-react";
import type { CompletedCourse, Course } from "@shared/schema";

const grades = ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "F"];
const semesters = ["Fall", "Spring", "Summer"];
const currentYear = new Date().getFullYear();
const years = Array.from({ length: 10 }, (_, i) => currentYear - i);

type CompletedCourseWithDetails = CompletedCourse & { course: Course };

export default function CoursesPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [selectedGrade, setSelectedGrade] = useState<string>("");
  const [selectedSemester, setSelectedSemester] = useState<string>("");
  const [selectedYear, setSelectedYear] = useState<string>(currentYear.toString());

  const { data: completedCourses, isLoading } = useQuery<CompletedCourseWithDetails[]>({
    queryKey: ["/api/student/completed-courses"],
  });

  const { data: courses } = useQuery<Course[]>({
    queryKey: ["/api/courses"],
  });

  const addCourseMutation = useMutation({
    mutationFn: async (data: { courseId: string; grade: string; semester: string; year: number }) => {
      return apiRequest("POST", "/api/student/completed-courses", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student/completed-courses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/student/audit"] });
      queryClient.invalidateQueries({ queryKey: ["/api/student/stats"] });
      setDialogOpen(false);
      resetForm();
      toast({ title: "Course added", description: "The course has been added to your history." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add course.", variant: "destructive" });
    },
  });

  const deleteCourseMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/student/completed-courses/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student/completed-courses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/student/audit"] });
      queryClient.invalidateQueries({ queryKey: ["/api/student/stats"] });
      toast({ title: "Course removed", description: "The course has been removed from your history." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to remove course.", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setSelectedCourse("");
    setSelectedGrade("");
    setSelectedSemester("");
    setSelectedYear(currentYear.toString());
  };

  const handleAddCourse = () => {
    if (!selectedCourse || !selectedGrade || !selectedSemester || !selectedYear) {
      toast({ title: "Missing fields", description: "Please fill in all fields.", variant: "destructive" });
      return;
    }
    addCourseMutation.mutate({
      courseId: selectedCourse,
      grade: selectedGrade,
      semester: selectedSemester,
      year: parseInt(selectedYear),
    });
  };

  const filteredCourses = completedCourses?.filter((cc) =>
    cc.course.code.toLowerCase().includes(search.toLowerCase()) ||
    cc.course.name.toLowerCase().includes(search.toLowerCase())
  );

  const groupedByYear = filteredCourses?.reduce((acc, cc) => {
    const key = `${cc.semester} ${cc.year}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(cc);
    return acc;
  }, {} as Record<string, CompletedCourseWithDetails[]>);

  const sortedSemesters = Object.keys(groupedByYear || {}).sort((a, b) => {
    const [semA, yearA] = a.split(" ");
    const [semB, yearB] = b.split(" ");
    if (yearA !== yearB) return parseInt(yearB) - parseInt(yearA);
    const semOrder = { Fall: 2, Summer: 1, Spring: 0 };
    return (semOrder[semB as keyof typeof semOrder] || 0) - (semOrder[semA as keyof typeof semOrder] || 0);
  });

  const getGradeColor = (grade: string) => {
    if (grade.startsWith("A")) return "bg-chart-2/10 text-chart-2 border-chart-2/20";
    if (grade.startsWith("B")) return "bg-primary/10 text-primary border-primary/20";
    if (grade.startsWith("C")) return "bg-chart-3/10 text-chart-3 border-chart-3/20";
    if (grade.startsWith("D")) return "bg-chart-5/10 text-chart-5 border-chart-5/20";
    return "bg-destructive/10 text-destructive border-destructive/20";
  };

  if (isLoading) {
    return <CoursesSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">My Courses</h1>
          <p className="text-muted-foreground">
            Manage your completed courses and grades.
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="button-add-completed-course">
              <Plus className="w-4 h-4" />
              Add Course
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Completed Course</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Course</Label>
                <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                  <SelectTrigger data-testid="select-course">
                    <SelectValue placeholder="Select a course" />
                  </SelectTrigger>
                  <SelectContent>
                    {courses?.map((course) => (
                      <SelectItem key={course.id} value={course.id}>
                        {course.code} - {course.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Grade</Label>
                <Select value={selectedGrade} onValueChange={setSelectedGrade}>
                  <SelectTrigger data-testid="select-grade">
                    <SelectValue placeholder="Select grade" />
                  </SelectTrigger>
                  <SelectContent>
                    {grades.map((grade) => (
                      <SelectItem key={grade} value={grade}>
                        {grade}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Semester</Label>
                  <Select value={selectedSemester} onValueChange={setSelectedSemester}>
                    <SelectTrigger data-testid="select-semester">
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
                    <SelectTrigger data-testid="select-year">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map((year) => (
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
                data-testid="button-submit-course"
              >
                {addCourseMutation.isPending ? "Adding..." : "Add Course"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search courses..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
          data-testid="input-search-courses"
        />
      </div>

      {sortedSemesters.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-8 h-8 text-muted-foreground" />
            </div>
            <h2 className="text-lg font-semibold mb-2">No Courses Yet</h2>
            <p className="text-muted-foreground mb-4">
              Add your completed courses to start tracking your academic history.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {sortedSemesters.map((semester) => (
            <Card key={semester}>
              <CardHeader>
                <CardTitle className="text-lg">{semester}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {groupedByYear?.[semester].map((cc) => (
                    <div
                      key={cc.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                      data-testid={`course-item-${cc.id}`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium">{cc.course.code}</span>
                          <Badge variant="secondary" size="sm">
                            {cc.credits} credits
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground truncate">
                          {cc.course.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge className={getGradeColor(cc.grade || "")}>
                          {cc.grade}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteCourseMutation.mutate(cc.id)}
                          disabled={deleteCourseMutation.isPending}
                          data-testid={`button-delete-course-${cc.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function CoursesSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-48" />
        </div>
        <Skeleton className="h-10 w-32" />
      </div>
      <Skeleton className="h-10 w-full" />
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-24" />
        </CardHeader>
        <CardContent className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
