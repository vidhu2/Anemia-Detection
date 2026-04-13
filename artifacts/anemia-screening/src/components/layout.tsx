import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Activity, LayoutDashboard, Search, LogOut, Eye, Settings, FilePlus } from "lucide-react";
import { useGetCurrentUser, useLogoutUser, getGetCurrentUserQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { useQueryClient } from "@tanstack/react-query";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [location, setLocation] = useLocation();
  const { data: user } = useGetCurrentUser();
  const logout = useLogoutUser();
  const queryClient = useQueryClient();

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        queryClient.setQueryData(getGetCurrentUserQueryKey(), { user: null });
        setLocation("/");
      },
    });
  };

  const navItems = [
    {
      title: "Overview",
      icon: LayoutDashboard,
      path: "/dashboard",
    },
    {
      title: "New Screening",
      icon: FilePlus,
      path: "/screen",
    },
  ];

  return (
    <SidebarProvider>
      <div className="flex h-screen overflow-hidden bg-background w-full">
        <Sidebar className="border-r border-border">
          <SidebarHeader className="p-4 border-b border-border bg-sidebar-primary text-sidebar-primary-foreground flex flex-row items-center gap-2 shadow-sm">
            <div className="bg-white/20 p-1 rounded-md">
              <Eye className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-sm tracking-wide leading-tight">R
              RetinaScreen</span>
              <span className="text-[10px] text-white/80 font-medium tracking-wider uppercase">CLINICAL WORKSTATION</span>
            </div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel className="text-xs font-semibold tracking-wider text-muted-foreground/70 uppercase mb-2">Workflow</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navItems.map((item) => (
                    <SidebarMenuItem key={item.path}>
                      <SidebarMenuButton
                        asChild
                        isActive={location.startsWith(item.path)}
                        tooltip={item.title}
                        className="font-medium text-sm data-[active=true]:bg-primary/10 data-[active=true]:text-primary data-[active=true]:font-semibold transition-all duration-200"
                      >
                        <Link href={item.path}>
                          <item.icon className="w-4 h-4 mr-2" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="p-4 border-t border-border bg-sidebar/50">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xs uppercase border border-primary/20">
                  {user?.user?.fullName?.substring(0, 2) || "MD"}
                </div>
                <div className="flex flex-col overflow-hidden">
                  <span className="text-sm font-medium truncate">{user?.user?.fullName || "Clinician"}</span>
                  <span className="text-xs text-muted-foreground truncate capitalize">{user?.user?.role || "Staff"}</span>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={handleLogout} className="w-full justify-start text-muted-foreground hover:text-foreground">
                <LogOut className="w-4 h-4 mr-2" />
                Secure Logout
              </Button>
            </div>
          </SidebarFooter>
        </Sidebar>
        <main className="flex-1 overflow-auto bg-slate-50/50 relative">
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
