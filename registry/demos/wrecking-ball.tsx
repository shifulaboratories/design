import { WreckingBall } from "@/components/ui/wrecking-ball";

export default function WreckingBallDemo() {
  return (
    <div className="@container w-full max-w-4xl">
      <WreckingBall word="SALE">
        <p className="text-sm font-medium">You broke it, you bought it</p>
        <p className="display mt-2 text-4xl @xl:text-6xl">40% off everything</p>
        <a href="#shop" className="mt-5 inline-flex h-11 items-center rounded-control bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
          Shop the sale
        </a>
      </WreckingBall>
    </div>
  );
}
