import { GravityHeadline } from "@/components/ui/gravity-headline";

export default function GravityHeadlineDemo() {
  return (
    // data-thumb-scroll only tells the thumbnail script to draw this one in motion.
    <div data-thumb-scroll="0">
      <GravityHeadline text={"Rules are\nmade to fall"} dropAfter={1.35}>
        <p className="max-w-md text-center leading-relaxed text-muted">Wait for it. Then pick up a letter and throw it at the others.</p>
      </GravityHeadline>
    </div>
  );
}
