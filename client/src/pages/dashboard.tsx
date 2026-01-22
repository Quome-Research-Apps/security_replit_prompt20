import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { 
  GraduationCap, 
  BookOpen, 
  Calendar, 
  TrendingUp, 
  CheckCircle, 
  Clock,
  AlertCircle,
  ArrowRight
} from "lucide-react";
import type { AuditResultData, StudentProfile, DegreeProgram } from "@shared/schema";

export default function Dashboard() {
  const { data: profile, isLoading: profileLoading } = useQuery<StudentProfile & { major?: DegreeProgram; minor?: DegreeProgram }>({
    queryKey: ["/api/student/profile"],
  });

  const { data: audit, isLoading: auditLoading } = useQuery<AuditResultData>({
    queryKey: ["/api/student/audit"],
    enabled: !!profile?.majorId,
  });

  const { data: stats, isLoading: statsLoading } = useQuery<{
    completedCourses: number;
    plannedCourses: number;
    currentSemesterCredits: number;
  }>({
    queryKey: ["/api/student/stats"],
  });

  const isLoading = profileLoading || auditLoading || statsLoading;

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  const hasProfile = !!profile?.majorId;
  const progress = audit?.overallProgress || 0;
  const cumulativeGpa = audit?.cumulativeGpa || 0;
  const majorGpa = audit?.majorGpa || 0;

  const requirementsSummary = audit?.requirements?.reduce(
    (acc, req) => {
      if (req.status === "met") acc.met++;
      else if (req.status === "in_progress") acc.inProgress++;
      else acc.notStarted++;
      return acc;
    },
    { met: 0, inProgress: 0, notStarted: 0 }
  ) || { met: 0, inProgress: 0, notStarted: 0 };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            Track your academic progress and plan your path to graduation.
          </p>
        </div>
        {hasProfile && (
          <Link href="/audit">
            <Button className="gap-2" data-testid="button-run-audit">
              <CheckCircle className="w-4 h-4" />
              Run Degree Audit
            </Button>
          </Link>
        )}
      </div>

      {!hasProfile ? (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <GraduationCap className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Complete Your Profile</h2>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Set up your academic profile to start tracking your degree progress and planning your courses.
            </p>
            <Link href="/profile">
              <Button className="gap-2" data-testid="button-setup-profile">
                Set Up Profile
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Overall Progress</CardTitle>
                <TrendingUp className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{Math.round(progress)}%</div>
                <Progress value={progress} className="mt-2" />
                <p className="text-xs text-muted-foreground mt-2">
                  {audit?.totalCreditsCompleted || 0} / {audit?.totalCreditsRequired || 120} credits
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Cumulative GPA</CardTitle>
                <GraduationCap className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{cumulativeGpa.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground mt-2">
                  Major GPA: {majorGpa.toFixed(2)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Courses Completed</CardTitle>
                <BookOpen className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats?.completedCourses || 0}</div>
                <p className="text-xs text-muted-foreground mt-2">
                  {stats?.plannedCourses || 0} courses planned
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Expected Graduation</CardTitle>
                <Calendar className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {profile?.expectedGraduationSemester || "Spring"} {profile?.expectedGraduationYear || "-"}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {profile?.major?.name || "No major selected"}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5" />
                  Requirements Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-chart-2" />
                    <span className="text-sm">Completed</span>
                  </div>
                  <span className="font-medium">{requirementsSummary.met}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-chart-3" />
                    <span className="text-sm">In Progress</span>
                  </div>
                  <span className="font-medium">{requirementsSummary.inProgress}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-muted-foreground" />
                    <span className="text-sm">Not Started</span>
                  </div>
                  <span className="font-medium">{requirementsSummary.notStarted}</span>
                </div>
                <Link href="/audit">
                  <Button variant="outline" className="w-full mt-2 gap-2" data-testid="button-view-audit">
                    View Full Audit
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link href="/courses">
                  <Button variant="outline" className="w-full justify-start gap-3" data-testid="button-add-course">
                    <BookOpen className="w-4 h-4" />
                    Add Completed Course
                  </Button>
                </Link>
                <Link href="/planner">
                  <Button variant="outline" className="w-full justify-start gap-3" data-testid="button-plan-semester">
                    <Calendar className="w-4 h-4" />
                    Plan Next Semester
                  </Button>
                </Link>
                <Link href="/catalog">
                  <Button variant="outline" className="w-full justify-start gap-3" data-testid="button-browse-catalog">
                    <GraduationCap className="w-4 h-4" />
                    Browse Course Catalog
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          {audit?.requirements && audit.requirements.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Requirement Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {audit.requirements.slice(0, 5).map((req) => (
                    <div key={req.id} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {req.status === "met" && <CheckCircle className="w-4 h-4 text-chart-2" />}
                          {req.status === "in_progress" && <Clock className="w-4 h-4 text-chart-3" />}
                          {req.status === "not_started" && <AlertCircle className="w-4 h-4 text-muted-foreground" />}
                          <span className="text-sm font-medium">{req.name}</span>
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {req.creditsCompleted + req.creditsPlanned} / {req.creditsRequired} credits
                        </span>
                      </div>
                      <Progress 
                        value={((req.creditsCompleted + req.creditsPlanned) / req.creditsRequired) * 100} 
                        className="h-2"
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-10 w-40" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-16 mb-2" />
              <Skeleton className="h-2 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
