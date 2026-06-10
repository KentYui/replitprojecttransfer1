import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { IntroAnimation } from "./components/IntroAnimation";
import Landing from "./pages/Landing";
import Chat from "./pages/Chat";
import Dashboard from "./pages/Dashboard";
import Settings from "./pages/Settings";
import ImageGen from "./pages/ImageGen";
import NotFound from "./pages/not-found";
import AppLayout from "./components/AppLayout";
import { useState } from "react";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/chat" component={() => <AppLayout><Chat /></AppLayout>} />
      <Route path="/dashboard" component={() => <AppLayout><Dashboard /></AppLayout>} />
      <Route path="/settings" component={() => <AppLayout><Settings /></AppLayout>} />
      <Route path="/image" component={() => <AppLayout><ImageGen /></AppLayout>} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [animationDone, setAnimationDone] = useState(() => {
    return localStorage.getItem('kent-intro-done') === 'true';
  });

  const handleAnimationComplete = () => {
    localStorage.setItem('kent-intro-done', 'true');
    setAnimationDone(true);
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        {!animationDone && <IntroAnimation onComplete={handleAnimationComplete} />}
        <div style={{ display: animationDone ? 'block' : 'none' }}>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
