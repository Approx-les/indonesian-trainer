import { Switch, Route, Router, useLocation } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme";
import Header from "@/components/Header";
import MobileNav from "@/components/MobileNav";
import Home from "@/pages/Home";
import LessonDetail from "@/pages/LessonDetail";
import ExercisePage from "@/pages/ExercisePage";
import ResultPage from "@/pages/ResultPage";
import ProgressPage from "@/pages/ProgressPage";
import AchievementsPage from "@/pages/AchievementsPage";
import NotFound from "@/pages/not-found";

function AppRouter() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/lesson/:lessonId" component={LessonDetail} />
      <Route path="/exercise/:lessonId/:exerciseId" component={ExercisePage} />
      <Route path="/result/:lessonId/:exerciseId" component={ResultPage} />
      <Route path="/progress" component={ProgressPage} />
      <Route path="/achievements" component={AchievementsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppShell() {
  const [location] = useLocation();
  const isExercise = location.startsWith("/exercise/");
  const isResult = location.startsWith("/result/");
  const isImmersive = isExercise || isResult;

  return (
    <div className="min-h-screen bg-background max-w-lg mx-auto relative">
      {!isImmersive && <Header />}
      {isExercise && <ExerciseHeader />}
      <main className={!isImmersive ? "pb-16" : ""}>
        <AppRouter />
      </main>
      {!isImmersive && <MobileNav />}
    </div>
  );
}

function ExerciseHeader() {
  return (
    <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-md" data-testid="exercise-header">
      {/* Minimal header for exercise — just the app name */}
    </header>
  );
}

function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Router hook={useHashLocation}>
            <AppShell />
          </Router>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
