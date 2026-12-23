import { IsometricCity } from "@/components/ui/isometric-city";

export default function IsometricCityDemo() {
  return (
    <IsometricCity
      label="Orders by city, last month"
      unit="orders"
      data={[
        { label: "Austin", value: 420 },
        { label: "Boston", value: 610 },
        { label: "Chicago", value: 980 },
        { label: "Dallas", value: 540 },
        { label: "Denver", value: 310 },
        { label: "Detroit", value: 260 },
        { label: "Houston", value: 720 },
        { label: "Los Angeles", value: 1240 },
        { label: "Miami", value: 830 },
        { label: "Nashville", value: 390 },
        { label: "New Orleans", value: 180 },
        { label: "New York", value: 1580 },
        { label: "Oakland", value: 470 },
        { label: "Orlando", value: 350 },
        { label: "Philadelphia", value: 690 },
        { label: "Phoenix", value: 560 },
        { label: "Pittsburgh", value: 240 },
        { label: "Portland", value: 430 },
        { label: "Raleigh", value: 290 },
        { label: "San Diego", value: 640 },
        { label: "San Jose", value: 510 },
        { label: "Seattle", value: 890 },
        { label: "St. Louis", value: 220 },
        { label: "Tampa", value: 330 },
        { label: "Tucson", value: 150 },
      ]}
    />
  );
}
