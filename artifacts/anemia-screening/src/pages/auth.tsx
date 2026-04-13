import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLoginUser, useRegisterUser, useGetCurrentUser, getGetCurrentUserQueryKey } from "@workspace/api-client-react";
import { Eye, ShieldCheck, ActivitySquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid hospital email"),
  password: z.string().min(1, "Password is required"),
});

const registerSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Please enter a valid hospital email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["admin", "clinician"]).default("clinician"),
});

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const { data: currentUser, isLoading } = useGetCurrentUser();
  const loginMutation = useLoginUser();
  const registerMutation = useRegisterUser();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isLoading && currentUser?.user) {
      setLocation("/dashboard");
    }
  }, [currentUser, isLoading, setLocation]);

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const registerForm = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      role: "clinician",
    },
  });

  const onLoginSubmit = (values: z.infer<typeof loginSchema>) => {
    loginMutation.mutate({ data: values }, {
      onSuccess: (res) => {
        toast({ title: "Authenticated successfully", description: "Welcome to RetinaScreen Station." });
        queryClient.setQueryData(getGetCurrentUserQueryKey(), { user: res.user });
        setLocation("/dashboard");
      },
      onError: (err: any) => {
        toast({ 
          title: "Authentication Failed", 
          description: err?.message || "Invalid credentials. Please verify and try again.", 
          variant: "destructive" 
        });
      }
    });
  };

  const onRegisterSubmit = (values: z.infer<typeof registerSchema>) => {
    registerMutation.mutate({ data: values }, {
      onSuccess: (res) => {
        toast({ title: "Account registered", description: "Your clinical account has been created." });
        queryClient.setQueryData(getGetCurrentUserQueryKey(), { user: res.user });
        setLocation("/dashboard");
      },
      onError: (err: any) => {
        toast({ 
          title: "Registration Failed", 
          description: err?.message || "Failed to create account.", 
          variant: "destructive" 
        });
      }
    });
  };

  if (isLoading) return <div className="h-screen w-full flex items-center justify-center bg-slate-50"><ActivitySquare className="w-8 h-8 text-primary animate-pulse" /></div>;

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-slate-50">
      {/* Brand Side */}
      <div className="hidden md:flex flex-1 bg-primary text-primary-foreground p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white to-transparent"></div>
        <div className="relative z-10 flex items-center gap-3">
          <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
            <Eye className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">RetinaScreen</h1>
            <p className="text-primary-foreground/80 font-medium tracking-wide uppercase text-xs">Clinical Decision Support</p>
          </div>
        </div>
        
        <div className="relative z-10 max-w-md">
          <h2 className="text-4xl font-semibold mb-6 leading-tight">Non-invasive anemia screening from retinal fundus imagery.</h2>
          <p className="text-primary-foreground/80 text-lg leading-relaxed">
            Secure, rapid, and explainable AI-driven risk assessment for point-of-care clinical workflows.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-primary-foreground/60 text-sm font-medium">
          <ShieldCheck className="w-5 h-5" />
          <span>HIPAA Compliant Environment</span>
        </div>
      </div>

      {/* Auth Side */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="md:hidden flex items-center gap-3 justify-center mb-8">
            <div className="bg-primary/10 p-2 rounded-xl text-primary">
              <Eye className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">RetinaScreen</h1>
            </div>
          </div>

          <Card className="border-slate-200 shadow-xl shadow-slate-200/50">
            <CardHeader className="space-y-1 text-center">
              <CardTitle className="text-2xl font-semibold tracking-tight">Workstation Access</CardTitle>
              <CardDescription className="text-slate-500">
                Authenticate with your hospital credentials
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="login" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="login">Sign In</TabsTrigger>
                  <TabsTrigger value="register">Register</TabsTrigger>
                </TabsList>
                
                <TabsContent value="login" className="animate-in fade-in-50 duration-500">
                  <Form {...loginForm}>
                    <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                      <FormField
                        control={loginForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-slate-700">Clinical Email</FormLabel>
                            <FormControl>
                              <Input placeholder="dr.smith@hospital.org" {...field} className="bg-slate-50" data-testid="input-email-login" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={loginForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-slate-700">Password</FormLabel>
                            <FormControl>
                              <Input type="password" placeholder="••••••••" {...field} className="bg-slate-50" data-testid="input-password-login" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button type="submit" className="w-full font-semibold" disabled={loginMutation.isPending} data-testid="button-login">
                        {loginMutation.isPending ? "Authenticating..." : "Access Workstation"}
                      </Button>
                    </form>
                  </Form>
                </TabsContent>

                <TabsContent value="register" className="animate-in fade-in-50 duration-500">
                  <Form {...registerForm}>
                    <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-4">
                      <FormField
                        control={registerForm.control}
                        name="fullName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-slate-700">Full Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Dr. Jane Smith" {...field} className="bg-slate-50" data-testid="input-fullname-register" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-slate-700">Clinical Email</FormLabel>
                            <FormControl>
                              <Input placeholder="jane.smith@hospital.org" {...field} className="bg-slate-50" data-testid="input-email-register" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={registerForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-slate-700">Password</FormLabel>
                            <FormControl>
                              <Input type="password" placeholder="••••••••" {...field} className="bg-slate-50" data-testid="input-password-register" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button type="submit" className="w-full font-semibold" disabled={registerMutation.isPending} data-testid="button-register">
                        {registerMutation.isPending ? "Registering..." : "Create Account"}
                      </Button>
                    </form>
                  </Form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
