import { Button } from "@/components/ui/button";
import { ArrowLeft, Check, Sparkles } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

const plans = [
  {
    name: "Free",
    tagline: "Get started",
    price: "$0",
    period: "",
    buttonText: "Current plan",
    buttonVariant: "outline" as const,
    disabled: true,
    highlighted: false,
    features: [
      "Chat with Sonic AI",
      "7 messages every 4 hours",
      "Basic text responses",
      "Light and dark mode",
      "Chat history access",
    ],
  },
  {
    name: "Pro",
    tagline: "For power users",
    price: "$9.99",
    period: "/ month",
    buttonText: "Get Pro plan",
    buttonVariant: "default" as const,
    disabled: false,
    highlighted: true,
    features: [
      "Everything in Free, plus:",
      "Unlimited messages",
      "Priority AI responses",
      "Voice assistant access",
      "Extended chat history",
      "Advanced AI capabilities",
      "Image generation",
    ],
  },
  {
    name: "Max",
    tagline: "Maximum power",
    price: "$29.99",
    period: "/ month",
    buttonText: "Get Max plan",
    buttonVariant: "default" as const,
    disabled: false,
    highlighted: false,
    features: [
      "Everything in Pro, plus:",
      "5x more usage than Pro",
      "Priority access at peak times",
      "Early access to new features",
      "Dedicated support",
      "Custom AI training",
    ],
  },
];

export default function UpgradePlan() {
  const { toast } = useToast();
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");

  const handleUpgrade = (planName: string) => {
    toast({
      title: "Coming Soon",
      description: `${planName} plan payment integration will be available shortly.`,
    });
  };

  return (
    <div className="flex h-full flex-col bg-zinc-50 dark:bg-zinc-950">
      <div className="flex items-center gap-3 px-4 py-3 border-b dark:border-zinc-800 bg-white/50 dark:bg-zinc-900/50">
        <Link href="/">
          <Button variant="ghost" size="icon" className="h-8 w-8" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <h1 className="font-semibold text-base tracking-tight">Choose your plan</h1>
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:p-8">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-bold mb-2">Upgrade your experience</h2>
            <p className="text-muted-foreground">
              Choose the plan that works best for you
            </p>
          </div>

          <div className="flex justify-center mb-8">
            <div className="inline-flex items-center rounded-full border dark:border-zinc-700 p-1 bg-white dark:bg-zinc-900">
              <button
                onClick={() => setBillingCycle("monthly")}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  billingCycle === "monthly"
                    ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                data-testid="button-monthly"
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingCycle("yearly")}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  billingCycle === "yearly"
                    ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                data-testid="button-yearly"
              >
                Yearly
                <span className="text-xs bg-green-500 text-white px-1.5 py-0.5 rounded-full">
                  Save 17%
                </span>
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4 md:gap-6">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-xl p-6 flex flex-col ${
                  plan.highlighted
                    ? "bg-zinc-900 text-white dark:bg-zinc-800 ring-2 ring-primary"
                    : "bg-white dark:bg-zinc-900 border dark:border-zinc-800"
                }`}
                data-testid={`card-plan-${plan.name.toLowerCase()}`}
              >
                <div className="mb-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Sparkles className={`h-5 w-5 ${plan.highlighted ? "text-primary" : "text-muted-foreground"}`} />
                  </div>
                  <h3 className="text-xl font-bold">{plan.name}</h3>
                  <p className={`text-sm ${plan.highlighted ? "text-zinc-400" : "text-muted-foreground"}`}>
                    {plan.tagline}
                  </p>
                </div>

                <div className="mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold">
                      {billingCycle === "yearly" && plan.price !== "$0"
                        ? `$${(parseFloat(plan.price.replace("$", "")) * 0.83 * 12).toFixed(0)}`
                        : plan.price}
                    </span>
                    <span className={`text-sm ${plan.highlighted ? "text-zinc-400" : "text-muted-foreground"}`}>
                      {plan.period && (billingCycle === "yearly" ? "/ year" : plan.period)}
                    </span>
                  </div>
                  {billingCycle === "yearly" && plan.price !== "$0" && (
                    <p className={`text-xs mt-1 ${plan.highlighted ? "text-zinc-400" : "text-muted-foreground"}`}>
                      ${(parseFloat(plan.price.replace("$", "")) * 0.83).toFixed(2)}/month billed annually
                    </p>
                  )}
                </div>

                <Button
                  variant={plan.buttonVariant}
                  className={`w-full mb-6 ${
                    plan.highlighted
                      ? "bg-white text-zinc-900 hover:bg-zinc-100"
                      : plan.disabled
                      ? "opacity-50"
                      : ""
                  }`}
                  disabled={plan.disabled}
                  onClick={() => handleUpgrade(plan.name)}
                  data-testid={`button-${plan.name.toLowerCase()}`}
                >
                  {plan.buttonText}
                </Button>

                <div className="flex-1">
                  <ul className="space-y-3">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm">
                        <Check className={`h-4 w-4 mt-0.5 flex-shrink-0 ${
                          plan.highlighted ? "text-primary" : "text-muted-foreground"
                        }`} />
                        <span className={plan.highlighted ? "text-zinc-200" : ""}>
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 text-center text-sm text-muted-foreground">
            <p>All plans include access to our core AI features. Upgrade or downgrade anytime.</p>
            <p className="mt-1">Questions? Contact our support team.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
