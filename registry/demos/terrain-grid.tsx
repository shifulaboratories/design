import { buttonVariants } from "@/components/ui/button";
import { TerrainGrid } from "@/components/ui/terrain-grid";

export default function TerrainGridDemo() {
  return (
    <TerrainGrid className="h-[36rem]">
      <h3 className="display text-4xl text-balance md:text-5xl">Cover more ground</h3>
      <p className="max-w-md text-balance text-muted">Route planning for field teams, from the first stop to the last.</p>
      <a href="#plan" className={buttonVariants()}>
        Plan a route
      </a>
    </TerrainGrid>
  );
}
