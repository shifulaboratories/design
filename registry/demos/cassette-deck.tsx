import { CassetteDeck } from "@/components/ui/cassette-deck";

const tracks = [
  { title: "Night bus", artist: "Shifu Tapes", src: "/audio/night-bus.mp3" },
  { title: "Paper moon", artist: "Shifu Tapes", src: "/audio/paper-moon.mp3" },
];

export default function CassetteDeckDemo() {
  return <CassetteDeck tracks={tracks} />;
}
