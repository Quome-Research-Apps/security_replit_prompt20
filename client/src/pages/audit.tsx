import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { 
  CheckCircle, 
  Clock, 
  AlertCircle, 
  RefreshCw, 
  GraduationCap,
  TrendingUp,
  BookOpen
} from "lucide-react";
import { Link } from "wouter";
import type { AuditResultData, RequirementStatus } from "@shared/schema";

export default function AuditPage() {
  const { toast } = useToast();

  const { data: audit, isLoading, refetch, isFetching } = useQuery<AuditResultData>({
    queryKey: ["/api/student/audit"],
  });

  const runAuditMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/student/audit/run");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student/audit"] });
      toast({ title: "Audit complete", description: "Your degree audit has been updated." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to run audit. Make sure you have a major selected.", variant: "destructive" });
    },
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "met":
        return <CheckCircle className="w-5 h-5 text-chart-2" />;
      case "in_progress":
        return <Clock className="w-5 h-5 text-chart-3" />;
      default:
        return <AlertCircle className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "met":
        return <Badge className="bg-chart-2/10 text-chart-2 border-chart-2/20">Completed</Badge>;
      case "in_progress":
        return <Badge className="bg-chart-3/10 text-chart-3 border-chart-3/20">In Progress</Badge>;
      default:
        return <Badge variant="secondary">Not Started</Badge>;
    }
  };

  const getCourseStatusBadge = (status: string, grade?: string) => {
    switch (status) {
      case "completed":
        return <Badge size="sm" className="bg-chart-2/10 text-chart-2 border-chart-2/20">{grade || "Completed"}</Badge>;
      case "planned":
        return <Badge size="sm" className="bg-primary/10 text-primary border-primary/20">Planned</Badge>;
      default:
        return <Badge size="sm" variant="outline">Available</Badge>;
    }
  };

  if (isLoading) {
    return <AuditSkeleton />;
  }

  if (!audit || !audit.requirements) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Degree Audit</h1>
          <p className="text-muted-foreground">
            Track your progress toward degree completion.
          </p>
        </div>
        <Card>
          <CardContent className="py-12 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <GraduationCap className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Set Up Your Profile</h2>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              To run a degree audit, you need to select your major in your profile settings.
            </p>
            <Link href="/profile">
              <Button data-testid="button-go-to-profile">Go to Profile</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const progress = audit.overallProgress;
  const requirementsMet = audit.requirements.filter((r) => r.status === "met").length;
  const totalRequirements = audit.requirements.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Degree Audit</h1>
          <p className="text-muted-foreground">
            Track your progress toward degree completion.
          </p>
        </div>
        <Button 
          onClick={() => runAuditMutation.mutate()}
          disabled={runAuditMutation.isPending || isFetching}
          className="gap-2"
          data-testid="button-run-audit"
        >
          <RefreshCw className={`w-4 h-4 ${(runAuditMutation.isPending || isFetching) ? "animate-spin" : ""}`} />
          {runAuditMutation.isPending || isFetching ? "Running..." : "Run Audit"}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overall Progress</CardTitle>
            <TrendingUp className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Math.round(progress)}%</div>
            <Progress value={progress} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Credits</CardTitle>
            <BookOpen className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {audit.totalCreditsCompleted}
              <span className="text-lg text-muted-foreground font-normal"> / {audit.totalCreditsRequired}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              +{audit.totalCreditsPlanned} planned
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cumulative GPA</CardTitle>
            <GraduationCap className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{audit.cumulativeGpa.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Major GPA: {audit.majorGpa.toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Requirements</CardTitle>
            <CheckCircle className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {requirementsMet}
              <span className="text-lg text-muted-foreground font-normal"> / {totalRequirements}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              requirements completed
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Requirements Checklist</CardTitle>
          <CardDescription>
            Detailed breakdown of your degree requirements and progress.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Accordion type="multiple" className="space-y-2">
            {audit.requirements.map((req) => (
              <AccordionItem 
                key={req.id} 
                value={req.id}
                className="border rounded-lg px-4"
              >
                <AccordionTrigger className="hover:no-underline py-4">
                  <div className="flex items-center gap-4 flex-1">
                    {getStatusIcon(req.status)}
                    <div className="flex-1 text-left">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium">{req.name}</span>
                        {getStatusBadge(req.status)}
                      </div>
                      <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                        <span>
                          {req.creditsCompleted + req.creditsPlanned} / {req.creditsRequired} credits
                        </span>
                        <Badge variant="outline" size="sm">{req.type}</Badge>
                      </div>
                    </div>
                    <div className="w-24 hidden sm:block">
                      <Progress 
                        value={((req.creditsCompleted + req.creditsPlanned) / req.creditsRequired) * 100} 
                        className="h-2"
                      />
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-4">
                  <div className="space-y-2 pt-2">
                    {req.courses.length === 0 ? (
                      <p className="text-sm text-muted-foreground py-4 text-center">
                        No specific courses defined for this requirement.
                      </p>
                    ) : (
                      req.courses.map(({ course, status, grade }) => (
                        <div 
                          key={course.id}
                          className="flex items-center justify-between p-3 rounded-md bg-muted/50"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium text-sm">{course.code}</span>
                              <Badge variant="secondary" size="sm">{course.credits} cr</Badge>
                            </div>
                            <p className="text-xs text-muted-foreground truncate mt-0.5">
                              {course.name}
                            </p>
                          </div>
                          {getCourseStatusBadge(status, grade)}
                        </div>
                      ))
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>
    </div>
  );
}

function AuditSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-48" />
        </div>
        <Skeleton className="h-10 w-32" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-20 mb-2" />
              <Skeleton className="h-2 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
