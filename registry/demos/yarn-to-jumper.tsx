import { YarnToJumper } from "@/components/ui/yarn-to-jumper";
import { buttonVariants } from "@/components/ui/button";

export default function YarnToJumperDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.66"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent motion-reduce:h-auto"
    >
      <YarnToJumper
        chapters={[
          { title: "One kilometre of wool.", text: "From forty sheep on one hill in Shetland. Scroll to cast on." },
          { title: "Row by row, by Morag.", text: "It takes her nine evenings and most of a detective series." },
          {
            title: "Yours by the first frost.",
            text: "We make sixty a winter, and number every one.",
            actions: (
              <a href="#" className={buttonVariants()}>
                Order the Heart jumper
              </a>
            ),
          },
        ]}
      />
    </div>
  );
}
