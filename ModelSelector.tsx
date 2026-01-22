import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown, Sparkles, Zap, Crown } from "lucide-react";
import { Link, useLocation } from "wouter";
import sonicLogo from "@assets/SpeedAI2_1768853042908.png";

const models = [
  {
    id: "free",
    name: "Sonic 1.0",
    description: "Free tier",
    icon: Sparkles,
    available: true,
  },
  {
    id: "pro",
    name: "Sonic 1.0 Pro",
    description: "Faster & smarter",
    icon: Zap,
    available: false,
  },
  {
    id: "max",
    name: "Sonic 1.0 Max",
    description: "Maximum power",
    icon: Crown,
    available: false,
  },
];

export function ModelSelector() {
  const [selectedModel, setSelectedModel] = useState(models[0]);
  const [, setLocation] = useLocation();

  const handleSelectModel = (model: typeof models[0]) => {
    if (!model.available) {
      setLocation("/upgrade");
      return;
    }
    setSelectedModel(model);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="ghost" 
          className="h-9 gap-1.5 px-2 font-medium"
          data-testid="button-model-selector"
        >
          <div className="flex items-center gap-1.5">
            <img 
              src={sonicLogo} 
              alt="Sonic" 
              className="h-6 w-6 rounded-md object-cover"
            />
            <span className="hidden sm:inline">{selectedModel.name}</span>
          </div>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        {models.map((model) => (
          <DropdownMenuItem
            key={model.id}
            onClick={() => handleSelectModel(model)}
            className="flex items-center gap-3 py-2.5 cursor-pointer"
            data-testid={`menu-item-model-${model.id}`}
          >
            <div className={`h-8 w-8 rounded-md flex items-center justify-center ${
              model.id === "free" 
                ? "bg-gradient-to-br from-violet-500 to-indigo-600" 
                : model.id === "pro"
                ? "bg-gradient-to-br from-amber-500 to-orange-600"
                : "bg-gradient-to-br from-rose-500 to-pink-600"
            }`}>
              <model.icon className="h-4 w-4 text-white" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">{model.name}</span>
                {!model.available && (
                  <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-medium">
                    PRO
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{model.description}</p>
            </div>
            {selectedModel.id === model.id && model.available && (
              <div className="h-2 w-2 rounded-full bg-green-500" />
            )}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild data-testid="menu-item-upgrade">
          <Link href="/upgrade" className="flex items-center text-primary cursor-pointer">
            <Crown className="h-3 w-3 mr-1.5" />
            Upgrade for Pro & Max models
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
