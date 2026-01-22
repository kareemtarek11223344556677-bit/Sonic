import { useRef } from "react";
import { LogOut, User, Camera, Settings, Crown, MessageSquare, Code2 } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useLocation } from "wouter";
import sonicLogo from "@assets/SpeedAI2_1768853042908.png";
import { useAuth } from "@/hooks/use-auth";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const navItems = [
  {
    title: "Sonic Chat",
    url: "/",
    icon: MessageSquare,
  },
  {
    title: "Vibe Coding",
    url: "/vibe-coding",
    icon: Code2,
  },
];

export function AppSidebar() {
  const { user } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [location] = useLocation();

  const updateProfileMutation = useMutation({
    mutationFn: async (profileImageUrl: string) => {
      return await apiRequest("PATCH", "/api/auth/profile", { profileImageUrl });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Profile updated",
        description: "Your profile picture has been updated.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update profile picture.",
        variant: "destructive",
      });
    },
  });

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  const handleProfilePictureClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file",
        description: "Please select an image file.",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select an image under 5MB.",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      updateProfileMutation.mutate(base64);
    };
    reader.readAsDataURL(file);

    e.target.value = "";
  };

  return (
    <Sidebar>
      <SidebarContent>
        <div className="p-4 border-b dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <img src={sonicLogo} alt="Sonic" className="h-8 w-8 rounded-lg" />
            <span className="font-bold text-lg dark:text-white">Sonic 1.0</span>
          </div>
        </div>
        <SidebarGroup>
          <SidebarGroupLabel>Models</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={location === item.url}
                    data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <a href={item.url}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      
      <SidebarFooter className="p-4 border-t dark:border-zinc-800">
        <div className="flex items-center gap-3 mb-3">
          <div 
            className="relative h-10 w-10 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden border border-zinc-200 dark:border-zinc-700 flex-shrink-0 cursor-pointer group"
            onClick={handleProfilePictureClick}
            data-testid="button-change-profile-picture"
          >
            {user?.profileImageUrl ? (
              <img src={user.profileImageUrl} alt={user.firstName || "User"} className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-sm font-bold text-zinc-400 dark:text-zinc-500">
                {user?.firstName?.[0] || <User className="h-5 w-5" />}
              </div>
            )}
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <Camera className="h-4 w-4 text-white" />
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
            data-testid="input-profile-picture"
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate dark:text-zinc-100">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {user?.email}
            </p>
          </div>
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild className="text-primary" data-testid="button-sidebar-upgrade">
              <a href="/upgrade">
                <Crown className="h-4 w-4" />
                <span>Upgrade Plan</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild data-testid="button-sidebar-settings">
              <a href="/settings">
                <Settings className="h-4 w-4" />
                <span>Settings</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={handleLogout} data-testid="button-sidebar-logout">
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
