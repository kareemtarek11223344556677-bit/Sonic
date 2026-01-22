import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Palette, Bell } from "lucide-react";
import { Link } from "wouter";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

const backgrounds = [
  { id: "default", name: "Default", class: "bg-zinc-50 dark:bg-zinc-900" },
  { id: "gradient-blue", name: "Blue Gradient", class: "bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-950 dark:to-indigo-950" },
  { id: "gradient-purple", name: "Purple Gradient", class: "bg-gradient-to-br from-purple-50 to-pink-100 dark:from-purple-950 dark:to-pink-950" },
  { id: "gradient-green", name: "Green Gradient", class: "bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-950 dark:to-emerald-950" },
  { id: "gradient-orange", name: "Orange Gradient", class: "bg-gradient-to-br from-orange-50 to-amber-100 dark:from-orange-950 dark:to-amber-950" },
  { id: "gradient-gray", name: "Gray Gradient", class: "bg-gradient-to-br from-gray-100 to-slate-200 dark:from-gray-900 dark:to-slate-900" },
];

export default function Settings() {
  const { toast } = useToast();
  const [selectedBg, setSelectedBg] = useState("default");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  useEffect(() => {
    const savedBg = localStorage.getItem("sonic-chat-background") || "default";
    setSelectedBg(savedBg);
    const savedNotifications = localStorage.getItem("sonic-notifications");
    setNotificationsEnabled(savedNotifications !== "false");
  }, []);

  const handleBackgroundChange = (bgId: string) => {
    setSelectedBg(bgId);
    localStorage.setItem("sonic-chat-background", bgId);
    toast({
      title: "Background updated",
      description: `Chat background has been changed.`,
    });
  };

  const handleNotificationToggle = (enabled: boolean) => {
    setNotificationsEnabled(enabled);
    localStorage.setItem("sonic-notifications", String(enabled));
    toast({
      title: enabled ? "Notifications enabled" : "Notifications disabled",
      description: enabled 
        ? "You will receive notifications for new messages." 
        : "You will not receive notifications.",
    });
  };

  return (
    <div className="flex h-full flex-col bg-white dark:bg-zinc-950">
      <div className="flex items-center gap-3 px-4 py-3 border-b dark:border-zinc-800 bg-white/50 dark:bg-zinc-900/50">
        <Link href="/">
          <Button variant="ghost" size="icon" className="h-8 w-8" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <h1 className="font-semibold text-base tracking-tight">Settings</h1>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="max-w-2xl mx-auto space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notifications
              </CardTitle>
              <CardDescription>
                Manage your notification preferences
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="notifications" className="text-sm font-medium">
                    Enable notifications
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Receive alerts for new messages and updates
                  </p>
                </div>
                <Switch
                  id="notifications"
                  checked={notificationsEnabled}
                  onCheckedChange={handleNotificationToggle}
                  data-testid="switch-notifications"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                Chat Background
              </CardTitle>
              <CardDescription>
                Choose a background style for your chat
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {backgrounds.map((bg) => (
                  <button
                    key={bg.id}
                    onClick={() => handleBackgroundChange(bg.id)}
                    className={`relative h-20 rounded-lg border-2 transition-all ${bg.class} ${
                      selectedBg === bg.id
                        ? "border-primary ring-2 ring-primary/20"
                        : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600"
                    }`}
                    data-testid={`button-bg-${bg.id}`}
                  >
                    <span className="absolute bottom-1 left-1 right-1 text-xs font-medium text-zinc-600 dark:text-zinc-300 bg-white/80 dark:bg-black/50 rounded px-1 py-0.5 truncate">
                      {bg.name}
                    </span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
