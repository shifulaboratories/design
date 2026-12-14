import { OnboardingChecklist } from "@/components/ui/onboarding-checklist";

export default function OnboardingChecklistDemo() {
  return (
    <OnboardingChecklist
      className="max-w-lg"
      subtitle="about 12 minutes left"
      dismissible
      steps={[
        { id: "workspace", title: "Name your workspace", estimate: "1 min", done: true },
        { id: "sdk", title: "Install the tracking snippet", estimate: "3 min", done: true },
        { id: "event", title: "Send your first event", estimate: "2 min", done: true },
        {
          id: "funnel",
          title: "Build a signup funnel",
          description: "Pick the steps from landing page to first project and see where new visitors drop off.",
          estimate: "4 min",
          actionLabel: "Create funnel",
        },
        {
          id: "invite",
          title: "Invite your team",
          description: "Bring in product and growth so everyone works from the same numbers.",
          estimate: "1 min",
          actionLabel: "Send invites",
        },
        {
          id: "alert",
          title: "Set a conversion alert",
          description: "Get a message when weekly signup conversion drops more than 10%.",
          estimate: "2 min",
          actionLabel: "Add alert",
        },
      ]}
    />
  );
}
