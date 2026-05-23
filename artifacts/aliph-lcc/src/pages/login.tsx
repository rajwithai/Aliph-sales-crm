import { useState } from "react";
import { useLogin } from "@workspace/api-client-react";
import { useAuth } from "@/components/auth-provider";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import aliphLogo from "@assets/Untitled_design_(37)_1779532712953.png";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const loginMutation = useLogin({
    mutation: {
      onSuccess: () => {
        setLocation("/dashboard");
        window.location.reload();
      },
      onError: (err) => {
        toast({
          title: "Access Denied",
          description: (err.data as any)?.error || "Invalid credentials",
          variant: "destructive",
        });
      }
    }
  });

  if (isAuthenticated) {
    setLocation("/dashboard");
    return null;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate({ data: { email, password } });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
      <div
        className="absolute inset-0 z-0 opacity-15 pointer-events-none"
        style={{ backgroundImage: "radial-gradient(ellipse at 50% 30%, hsl(40 88% 44% / 0.5) 0%, transparent 60%)" }}
      />
      
      <Card className="w-full max-w-md z-10 border-border bg-card/80 backdrop-blur-xl shadow-2xl">
        <CardHeader className="space-y-3 text-center pb-6 pt-8">
          <div className="mx-auto mb-2">
            <img
              src={aliphLogo}
              alt="Aliph Solutions"
              className="h-16 w-auto mx-auto object-contain"
            />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">Lead Command Center</CardTitle>
          <CardDescription className="text-muted-foreground uppercase tracking-widest text-xs">
            Sign in to your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Input
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-background/50 border-border focus:border-primary"
                required
              />
            </div>
            <div className="space-y-2">
              <Input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-background/50 border-border focus:border-primary"
                required
              />
            </div>
            <Button 
              type="submit" 
              className="w-full font-semibold mt-4" 
              size="lg"
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? "Authenticating..." : "Authenticate"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
