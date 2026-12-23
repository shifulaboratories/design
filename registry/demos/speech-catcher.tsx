import { SpeechCatcher, type SpeechLine } from "@/components/ui/speech-catcher";

const lines: SpeechLine[] = [
  {
    speaker: "Ana",
    words: ["Okay,", "the new", "checkout", { text: "goes live on Thursday.", id: "launch", kind: "date", title: "Checkout goes live", detail: "Thu 22 Jan" }],
  },
  {
    speaker: "Tom",
    words: ["Then", { text: "I'll test refunds", id: "refunds", kind: "task", title: "Test refunds", detail: "Tom, by Wed" }, "before that.", "Can", { text: "Priya from support", id: "priya", kind: "person", title: "Priya Nair", detail: "Support lead" }, "join us?"],
  },
  {
    speaker: "Ana",
    words: ["Sure.", "And", "what if", { text: "we saved the cart by email?", id: "cart", kind: "idea", title: "Email me my cart", detail: "Ana" }],
  },
];

export default function SpeechCatcherDemo() {
  return <SpeechCatcher lines={lines} />;
}
