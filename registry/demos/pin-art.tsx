import { PinArt } from "@/components/ui/pin-art";

export default function PinArtDemo() {
  return (
    <div className="@container w-full max-w-4xl">
      <PinArt
        label="The word HELLO, a heart and a lightning bolt in raised pins"
        shapes={[
          { text: "HELLO" },
          { path: "M12 21C5.5 16.2 2 12.6 2 8.4 2 5.3 4.4 3 7.3 3c1.9 0 3.6.9 4.7 2.5C13.1 3.9 14.8 3 16.7 3 19.6 3 22 5.3 22 8.4c0 4.2-3.5 7.8-10 12.6Z" },
          { path: "M13.5 1 4 14h6.5L9 23 20 9.5h-7L13.5 1Z" },
        ]}
      />
    </div>
  );
}
