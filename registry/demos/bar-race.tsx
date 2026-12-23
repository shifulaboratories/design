import { BarRace } from "@/components/ui/bar-race";

export default function BarRaceDemo() {
  return (
    <BarRace
      title="Where new customers came from"
      moments={["2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"]}
      racers={[
        { name: "Trade shows", values: [820, 910, 980, 240, 310, 620, 740, 800, 830, 850] },
        { name: "Cold calls", values: [760, 780, 800, 860, 820, 790, 700, 610, 520, 440] },
        { name: "Print ads", values: [610, 590, 540, 420, 360, 300, 260, 210, 180, 150] },
        { name: "Search", values: [420, 560, 740, 980, 1260, 1480, 1690, 1820, 1760, 1610] },
        { name: "Email", values: [380, 470, 560, 760, 900, 1010, 1080, 1150, 1220, 1290] },
        { name: "Referrals", values: [350, 420, 530, 610, 780, 980, 1240, 1560, 1920, 2310] },
        { name: "Social", values: [140, 260, 430, 720, 1010, 1330, 1420, 1380, 1400, 1440] },
        { name: "Webinars", values: [40, 70, 120, 690, 940, 810, 720, 690, 710, 730] },
        { name: "Podcasts", values: [20, 50, 110, 230, 380, 520, 690, 880, 1010, 1120] },
        { name: "AI assistants", values: [0, 0, 0, 0, 0, 30, 310, 940, 1880, 2960], highlight: true },
      ]}
    />
  );
}
