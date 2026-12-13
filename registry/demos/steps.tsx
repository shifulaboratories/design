import { Steps } from "@/components/ui/steps";

export default function StepsDemo() {
  return (
    <Steps
      eyebrow="The method"
      title="Three rungs. Every property climbs all three."
      description="A property is not done when it explains the job. It is done when it has decided the tools and built the one that does the work."
      steps={[
        { title: "Know the trade", description: "Read everything public, keep what survives, publish it in the order the work happens." },
        { title: "Pick the tools", description: "Four hundred options is not an answer. Rank them, name a default, say what to skip." },
        { title: "Do the work", description: "The last rung is software: not advice about the artifact, the thing that produces it." },
      ]}
    />
  );
}
