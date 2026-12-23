import { ThoughtTree, type Thought } from "@/components/ui/thought-tree";

const thoughts: Thought[] = [
  { id: "ads", text: "Did fewer people see the ads?" },
  { id: "form", text: "Did something in sign-up break?" },
  { id: "spend", from: "ads", text: "Check the ad spend", dropped: "Spend is flat, week on week." },
  { id: "season", text: "Is it just the holidays?" },
  { id: "speed", from: "form", text: "Is the page slower?", dropped: "Load time hasn't moved." },
  { id: "clicks", from: "ads", text: "Check clicks per country", dropped: "Every country clicks as usual." },
  { id: "last-year", from: "season", text: "Compare with last December", dropped: "Last December went up." },
  { id: "fields", from: "form", text: "Where do people stop typing?" },
  { id: "email", from: "fields", text: "The email field", dropped: "Same drop-off as before." },
  { id: "phone", from: "fields", text: "The phone field" },
  { id: "weekend", from: "season", text: "Look at weekends only", dropped: "Weekdays fell just as much." },
  { id: "devices", from: "phone", text: "Only on iPhones?", dropped: "It happens on every device." },
  { id: "bug", from: "phone", text: "The phone field rejects +44 numbers since Tuesday's release", answer: true },
];

export default function ThoughtTreeDemo() {
  return <ThoughtTree question="Why did sign-ups drop this week?" thoughts={thoughts} />;
}
