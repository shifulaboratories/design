import { SourceThreads } from "@/components/ui/source-threads";

export default function SourceThreadsDemo() {
  return (
    <SourceThreads
      answer={[
        "Yes, you can bring the dog. ",
        { text: "Dogs are welcome in cabins 1 to 4", source: "rules", quote: "Dogs may stay in cabins one to four" },
        " for ",
        { text: "a flat $25 a stay", source: "prices", quote: "$25 per stay, however many nights" },
        ". Book early: ",
        { text: "those cabins sell out about six weeks ahead in summer", source: "report", quote: "dog-friendly cabins filled 41 days ahead on average" },
        ". Near the water, ",
        { text: "keep them on a lead until 31 July", source: "rules", quote: "on a lead by the shore until 31 July" },
        " while the swans nest.",
      ]}
      sources={[
        {
          id: "rules",
          title: "House rules",
          from: "lakecabins.example",
          text: "Check-in is from 3 pm and quiet hours start at 10. Dogs may stay in cabins one to four and in the garden room. Please keep them on a lead by the shore until 31 July, when the young swans leave the nest. Fires are allowed in the stone pits only.",
          href: "#house-rules",
        },
        {
          id: "prices",
          title: "Prices 2026",
          from: "prices-2026.pdf, page 3",
          text: "All cabins include linen, firewood and the rowing boat. Extra guests are $30 a night. Pets are $25 per stay, however many nights you book. Late checkout is free on weekdays if the cabin isn't needed.",
          href: "#prices",
        },
        {
          id: "report",
          title: "Summer booking report",
          from: "Shared drive",
          text: "July was our busiest month so far. Lakeside cabins filled 33 days ahead, and dog-friendly cabins filled 41 days ahead on average. Midweek stays grew the most, mainly from guests within two hours' drive.",
          href: "#report",
        },
      ]}
    />
  );
}
