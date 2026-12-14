import { DataChat } from "@/components/ui/data-chat";

export default function DataChatDemo() {
  return (
    <DataChat
      sources={["HubSpot", "Stripe"]}
      messages={[
        { role: "user", text: "Which reps closed the most revenue last month?" },
        {
          role: "assistant",
          text: "Priya led November with $48.2k across 14 deals, about a third of the team's total. Marcus closed fewer deals but at the highest average size.",
          prefix: "$",
          chart: [
            { label: "Priya S.", value: 48200 },
            { label: "Marcus L.", value: 39500 },
            { label: "Jen O.", value: 27100 },
            { label: "Tom W.", value: 18800 },
          ],
          table: {
            columns: ["Rep", "Deals", "Avg deal"],
            rows: [
              ["Priya S.", 14, "$3.4k"],
              ["Marcus L.", 7, "$5.6k"],
              ["Jen O.", 11, "$2.5k"],
              ["Tom W.", 8, "$2.4k"],
            ],
          },
          query: "select owner, count(*) as deals, sum(amount) as revenue\nfrom deals\nwhere stage = 'closed_won'\n  and close_date >= '2026-11-01' and close_date < '2026-12-01'\ngroup by owner order by revenue desc;",
          meta: "From 40 closed deals · HubSpot · 1.8s",
        },
      ]}
      suggestions={["Compare with October", "Which deals are stuck?", "Forecast December"]}
    />
  );
}
