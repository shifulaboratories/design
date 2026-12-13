import { RecommendationCard } from "@/components/ui/recommendation-card";
import { Button } from "@/components/ui/button";

export default function RecommendationCardDemo() {
  return (
    <RecommendationCard
      question="Make annual billing the default?"
      suggestion="Annual is picked by 61% of people who see both options, and churn is half of monthly. Defaulting to it should lift revenue per sign-up by about 14%."
      confidence="high"
      alternatives={[
        { label: "Show a savings badge only", note: "Smaller lift" },
        { label: "Keep monthly as default", note: "No change" },
      ]}
      actions={
        <>
          <Button variant="ghost" size="sm">Not now</Button>
          <Button size="sm">Apply</Button>
        </>
      }
    />
  );
}
