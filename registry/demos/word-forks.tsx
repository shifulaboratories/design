import { WordForks, type WordFork } from "@/components/ui/word-forks";

const close: WordFork[] = [
  { text: "by Friday.", chance: 0.58 },
  { text: "before lunch.", chance: 0.27 },
  { text: "while you sleep.", chance: 0.15 },
];
const work: WordFork[] = [
  { text: "your invoices", chance: 0.46, then: [{ text: "paid", chance: 0.72, then: close }, { text: "sorted", chance: 0.28, then: close }] },
  { text: "the boring parts", chance: 0.33, then: [{ text: "done", chance: 0.8, then: close }, { text: "gone", chance: 0.2, then: close }] },
  { text: "month end", chance: 0.21, then: [{ text: "finished", chance: 0.64, then: close }, { text: "over with", chance: 0.36, then: close }] },
];

const forks: WordFork[] = [
  { text: "can get", chance: 0.52, then: work },
  {
    text: "quietly gets",
    chance: 0.3,
    then: work,
  },
  {
    text: "will never",
    chance: 0.18,
    then: [
      {
        text: "ask you",
        chance: 0.61,
        then: [
          { text: "for a receipt", chance: 0.66, then: [{ text: "twice.", chance: 0.7 }, { text: "again.", chance: 0.3 }] },
          { text: "to export a CSV", chance: 0.34, then: [{ text: "again.", chance: 0.75 }, { text: "on a Sunday.", chance: 0.25 }] },
        ],
      },
      { text: "lose", chance: 0.39, then: [{ text: "a receipt", chance: 0.7, then: [{ text: "again.", chance: 1 }] }, { text: "its temper", chance: 0.3, then: [{ text: "with your bank.", chance: 1 }] }] },
    ],
  },
];

export default function WordForksDemo() {
  return <WordForks start="Our new assistant" forks={forks} />;
}
