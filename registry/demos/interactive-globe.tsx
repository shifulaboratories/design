import { InteractiveGlobe } from "@/components/ui/interactive-globe";

export default function InteractiveGlobeDemo() {
  return (
    <InteractiveGlobe
      cities={[
        { name: "San Francisco", lat: 37.8, lng: -122.4 },
        { name: "New York", lat: 40.7, lng: -74 },
        { name: "São Paulo", lat: -23.5, lng: -46.6 },
        { name: "London", lat: 51.5, lng: -0.1 },
        { name: "Lagos", lat: 6.5, lng: 3.4 },
        { name: "Dubai", lat: 25.2, lng: 55.3 },
        { name: "Mumbai", lat: 19.1, lng: 72.9 },
        { name: "Singapore", lat: 1.4, lng: 103.8 },
        { name: "Tokyo", lat: 35.7, lng: 139.7 },
        { name: "Sydney", lat: -33.9, lng: 151.2 },
      ]}
      arcs={[
        { from: "San Francisco", to: "New York" },
        { from: "New York", to: "London" },
        { from: "São Paulo", to: "New York" },
        { from: "London", to: "Lagos" },
        { from: "Lagos", to: "São Paulo" },
        { from: "London", to: "Dubai" },
        { from: "Dubai", to: "Mumbai" },
        { from: "Mumbai", to: "Singapore" },
        { from: "Singapore", to: "Tokyo" },
        { from: "Singapore", to: "Sydney" },
        { from: "Tokyo", to: "San Francisco" },
      ]}
    />
  );
}
