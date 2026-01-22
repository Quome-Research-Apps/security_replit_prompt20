import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { User, GraduationCap, Save, Calendar } from "lucide-react";
import { useState, useEffect } from "react";
import type { StudentProfile, DegreeProgram } from "@shared/schema";

const semesters = ["Spring", "Summer", "Fall"];
const currentYear = new Date().getFullYear();
const graduationYears = Array.from({ length: 8 }, (_, i) => currentYear + i);

export default function ProfilePage() {
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: profile, isLoading: profileLoading } = useQuery<StudentProfile>({
    queryKey: ["/api/student/profile"],
  });

  const { data: programs, isLoading: programsLoading } = useQuery<DegreeProgram[]>({
    queryKey: ["/api/degree-programs"],
  });

  const [majorId, setMajorId] = useState<string>("");
  const [minorId, setMinorId] = useState<string>("");
  const [gradYear, setGradYear] = useState<string>("");
  const [gradSemester, setGradSemester] = useState<string>("");
  const [startYear, setStartYear] = useState<string>("");

  useEffect(() => {
    if (profile) {
      setMajorId(profile.majorId || "");
      setMinorId(profile.minorId || "");
      setGradYear(profile.expectedGraduationYear?.toString() || "");
      setGradSemester(profile.expectedGraduationSemester || "");
      setStartYear(profile.startYear?.toString() || "");
    }
  }, [profile]);

  const updateProfileMutation = useMutation({
    mutationFn: async (data: Partial<StudentProfile>) => {
      return apiRequest("PATCH", "/api/student/profile", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student/profile"] });
      queryClient.invalidateQueries({ queryKey: ["/api/student/audit"] });
      toast({ title: "Profile updated", description: "Your profile has been saved." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update profile.", variant: "destructive" });
    },
  });

  const handleSave = () => {
    updateProfileMutation.mutate({
      majorId: majorId || null,
      minorId: minorId || null,
      expectedGraduationYear: gradYear ? parseInt(gradYear) : null,
      expectedGraduationSemester: gradSemester || null,
      startYear: startYear ? parseInt(startYear) : null,
    });
  };

  const getInitials = (firstName?: string | null, lastName?: string | null) => {
    const first = firstName?.charAt(0) || "";
    const last = lastName?.charAt(0) || "";
    return (first + last).toUpperCase() || "U";
  };

  const isLoading = profileLoading || programsLoading;

  if (isLoading) {
    return <ProfileSkeleton />;
  }

  const startYears = Array.from({ length: 10 }, (_, i) => currentYear - i);

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">Profile</h1>
        <p className="text-muted-foreground">
          Manage your academic profile and settings.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            Account Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Avatar className="w-16 h-16">
              <AvatarImage src={user?.profileImageUrl || undefined} alt={user?.firstName || "User"} />
              <AvatarFallback className="text-lg bg-primary text-primary-foreground">
                {getInitials(user?.firstName, user?.lastName)}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-lg font-medium">
                {user?.firstName ? `${user.firstName} ${user.lastName || ""}`.trim() : "Student"}
              </p>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5" />
            Academic Information
          </CardTitle>
          <CardDescription>
            Set your major, minor, and expected graduation date.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Major</Label>
            <Select value={majorId} onValueChange={setMajorId}>
              <SelectTrigger data-testid="select-major">
                <SelectValue placeholder="Select your major" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No major selected</SelectItem>
                {programs?.map((program) => (
                  <SelectItem key={program.id} value={program.id}>
                    {program.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Minor (Optional)</Label>
            <Select value={minorId} onValueChange={setMinorId}>
              <SelectTrigger data-testid="select-minor">
                <SelectValue placeholder="Select your minor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No minor</SelectItem>
                {programs?.map((program) => (
                  <SelectItem key={program.id} value={program.id}>
                    {program.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Start Year</Label>
            <Select value={startYear} onValueChange={setStartYear}>
              <SelectTrigger data-testid="select-start-year">
                <SelectValue placeholder="When did you start?" />
              </SelectTrigger>
              <SelectContent>
                {startYears.map((year) => (
                  <SelectItem key={year} value={year.toString()}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Expected Graduation Semester</Label>
              <Select value={gradSemester} onValueChange={setGradSemester}>
                <SelectTrigger data-testid="select-grad-semester">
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
              <Label>Expected Graduation Year</Label>
              <Select value={gradYear} onValueChange={setGradYear}>
                <SelectTrigger data-testid="select-grad-year">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {graduationYears.map((year) => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button 
            onClick={handleSave} 
            disabled={updateProfileMutation.isPending}
            className="gap-2"
            data-testid="button-save-profile"
          >
            <Save className="w-4 h-4" />
            {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="space-y-6 max-w-2xl">
      <div className="space-y-2">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-4 w-48" />
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Skeleton className="w-16 h-16 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-48" />
            </div>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent className="space-y-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
