import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { GraduationCap, BookOpen, TrendingUp, CheckCircle, Calendar, BarChart3 } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-background/80 border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-md bg-primary flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="text-lg font-semibold">DegreeTrack</span>
            </div>
            <div className="hidden md:flex items-center gap-6">
              <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="link-features">Features</a>
              <a href="#how-it-works" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="link-how-it-works">How It Works</a>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <a href="/api/login">
                <Button data-testid="button-login">Sign In</Button>
              </a>
            </div>
          </div>
        </div>
      </nav>

      <section className="pt-32 pb-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="space-y-4">
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-bold leading-tight">
                  Plan Your Path to{" "}
                  <span className="text-primary">Graduation</span>
                </h1>
                <p className="text-lg text-muted-foreground max-w-lg">
                  Your comprehensive academic planning companion. Track courses, 
                  plan semesters, and ensure you're on track to fulfill all degree requirements.
                </p>
              </div>
              
              <div className="flex flex-wrap gap-3">
                <a href="/api/login">
                  <Button size="lg" className="gap-2" data-testid="button-get-started">
                    <GraduationCap className="w-4 h-4" />
                    Get Started Free
                  </Button>
                </a>
                <a href="#features">
                  <Button size="lg" variant="outline" data-testid="button-learn-more">
                    Learn More
                  </Button>
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-chart-2" />
                  <span>Free forever</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-chart-2" />
                  <span>No credit card required</span>
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="aspect-square max-w-lg mx-auto">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-chart-2/20 rounded-3xl blur-3xl" />
                <div className="relative bg-card border rounded-2xl p-6 shadow-lg">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 pb-4 border-b">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <GraduationCap className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">B.S. Computer Science</p>
                        <p className="text-sm text-muted-foreground">Expected: May 2026</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Overall Progress</span>
                          <span className="font-medium">78%</span>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div className="h-full w-[78%] bg-primary rounded-full transition-all" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 pt-2">
                        <div className="p-3 bg-muted/50 rounded-lg">
                          <p className="text-2xl font-bold">3.72</p>
                          <p className="text-xs text-muted-foreground">Cumulative GPA</p>
                        </div>
                        <div className="p-3 bg-muted/50 rounded-lg">
                          <p className="text-2xl font-bold">94</p>
                          <p className="text-xs text-muted-foreground">Credits Completed</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="py-20 px-4 bg-muted/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-serif font-bold mb-4">Everything You Need to Succeed</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Powerful tools designed to help you navigate your academic journey with confidence.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card className="group hover-elevate">
              <CardContent className="p-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                  <BookOpen className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold">Course Management</h3>
                <p className="text-sm text-muted-foreground">
                  Log completed courses with grades and browse the full course catalog. 
                  Track your academic history in one place.
                </p>
              </CardContent>
            </Card>

            <Card className="group hover-elevate">
              <CardContent className="p-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-chart-2/10 flex items-center justify-center group-hover:bg-chart-2/20 transition-colors">
                  <Calendar className="w-6 h-6 text-chart-2" />
                </div>
                <h3 className="text-lg font-semibold">Semester Planning</h3>
                <p className="text-sm text-muted-foreground">
                  Drag and drop courses to plan future semesters. 
                  Visualize your path to graduation with our intuitive planner.
                </p>
              </CardContent>
            </Card>

            <Card className="group hover-elevate">
              <CardContent className="p-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-chart-4/10 flex items-center justify-center group-hover:bg-chart-4/20 transition-colors">
                  <CheckCircle className="w-6 h-6 text-chart-4" />
                </div>
                <h3 className="text-lg font-semibold">Degree Audit</h3>
                <p className="text-sm text-muted-foreground">
                  Run automated audits to check your progress against degree requirements. 
                  See exactly what you need to graduate.
                </p>
              </CardContent>
            </Card>

            <Card className="group hover-elevate">
              <CardContent className="p-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-chart-3/10 flex items-center justify-center group-hover:bg-chart-3/20 transition-colors">
                  <BarChart3 className="w-6 h-6 text-chart-3" />
                </div>
                <h3 className="text-lg font-semibold">GPA Calculator</h3>
                <p className="text-sm text-muted-foreground">
                  Automatically calculate your cumulative and major-specific GPA. 
                  Track your academic performance over time.
                </p>
              </CardContent>
            </Card>

            <Card className="group hover-elevate">
              <CardContent className="p-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-chart-5/10 flex items-center justify-center group-hover:bg-chart-5/20 transition-colors">
                  <TrendingUp className="w-6 h-6 text-chart-5" />
                </div>
                <h3 className="text-lg font-semibold">Progress Tracking</h3>
                <p className="text-sm text-muted-foreground">
                  Monitor your progress with visual indicators. 
                  Stay motivated with clear milestones and achievements.
                </p>
              </CardContent>
            </Card>

            <Card className="group hover-elevate">
              <CardContent className="p-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                  <GraduationCap className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold">Multiple Degrees</h3>
                <p className="text-sm text-muted-foreground">
                  Support for majors, minors, and dual degrees. 
                  Plan complex academic paths with ease.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-serif font-bold mb-4">How It Works</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Get started in minutes and take control of your academic future.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto text-2xl font-bold text-primary">
                1
              </div>
              <h3 className="text-lg font-semibold">Create Your Profile</h3>
              <p className="text-sm text-muted-foreground">
                Sign in and set up your academic profile with your major, minor, and expected graduation date.
              </p>
            </div>
            
            <div className="text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto text-2xl font-bold text-primary">
                2
              </div>
              <h3 className="text-lg font-semibold">Add Your Courses</h3>
              <p className="text-sm text-muted-foreground">
                Log the courses you've completed and plan future semesters with our drag-and-drop interface.
              </p>
            </div>
            
            <div className="text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto text-2xl font-bold text-primary">
                3
              </div>
              <h3 className="text-lg font-semibold">Run Your Audit</h3>
              <p className="text-sm text-muted-foreground">
                Click "Run Audit" to see your progress and exactly what's needed to complete your degree.
              </p>
            </div>
          </div>
          
          <div className="text-center mt-12">
            <a href="/api/login">
              <Button size="lg" className="gap-2" data-testid="button-start-now">
                Start Planning Now
                <GraduationCap className="w-4 h-4" />
              </Button>
            </a>
          </div>
        </div>
      </section>

      <footer className="py-8 px-4 border-t">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
              <GraduationCap className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-semibold">DegreeTrack</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © 2026 DegreeTrack. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
