import { ReflowText } from "@/components/ui/reflow-text";

const story = `Most pages hold still and hope you scroll. This one gets out of the way. Pick up a planet and drag it through the middle of a sentence: every line breaks again, on both sides, before you notice it moved.

Nothing here is a picture of text. The words are measured once, then poured into whatever space is left, sixty times a second. Throw something and the paragraph opens in front of it and closes behind it, the way a crowd does for someone in a hurry.

We think reading should feel like this more often. A story can have weight in it. It can have a moon that drifts across the second paragraph because somebody thought it would be nice, and it can still be read from the first word to the last.`;

const ball = "block size-full rounded-full shadow-ui";

export default function ReflowTextDemo() {
  return (
    <div className="@container w-full max-w-3xl">
      <h3 className="display mb-6 text-(length:--type-title) text-balance text-foreground">Throw something at this page</h3>
      <ReflowText
        text={story}
        className="@xl:text-lg"
        objects={[
          {
            name: "Planet",
            size: 190,
            x: 0.62,
            y: 0.3,
            content: (
              <span
                className={ball}
                style={{
                  background:
                    "radial-gradient(circle at 32% 26%, rgb(255 255 255 / .75), transparent 22%), radial-gradient(circle at 34% 30%, transparent 42%, rgb(0 0 0 / .5) 100%), repeating-linear-gradient(168deg, var(--accent) 0 14%, color-mix(in oklab, var(--accent) 72%, white) 17% 25%, color-mix(in oklab, var(--accent) 80%, black) 28% 34%, var(--accent) 38%)",
                }}
              />
            ),
          },
          {
            name: "Moon",
            size: 104,
            x: 0.2,
            y: 0.72,
            content: (
              <span
                className={ball}
                style={{
                  background:
                    "radial-gradient(circle at 34% 30%, transparent 38%, rgb(0 0 0 / .55) 100%), radial-gradient(circle at 62% 34%, rgb(0 0 0 / .16) 0 9%, transparent 11%), radial-gradient(circle at 36% 62%, rgb(0 0 0 / .14) 0 14%, transparent 16%), radial-gradient(circle at 68% 70%, rgb(0 0 0 / .15) 0 6%, transparent 8%), color-mix(in oklab, var(--foreground) 12%, white)",
                }}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
