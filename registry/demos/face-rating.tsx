import { FaceRating } from "@/components/ui/face-rating";

export default function FaceRatingDemo() {
  return (
    <div className="w-full max-w-sm rounded-ui border border-border bg-surface px-6 py-7 shadow-ui">
      <FaceRating label="How was your stay?" defaultValue={4} />
    </div>
  );
}
