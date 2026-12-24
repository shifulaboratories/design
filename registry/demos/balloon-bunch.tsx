import { BalloonBunch } from "@/components/ui/balloon-bunch";

export default function BalloonBunchDemo() {
  return (
    <div className="@container w-full max-w-xl">
      <BalloonBunch
        label="Balloons for the studio's fifth birthday"
        balloons={[
          { text: "5", note: "Five years of Form 27" },
          { text: "Yay", note: "Thank you for coming" },
          { text: "212", note: "212 projects shipped" },
          { text: "14", note: "14 people, one dog" },
          { text: "Cake", note: "Cake is in the kitchen" },
          { note: "This one was just air" },
          { text: "Oslo", note: "A second studio, in Oslo" },
          { note: "Here is to the next five" },
        ]}
      />
    </div>
  );
}
