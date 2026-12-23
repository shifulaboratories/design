import { CardStack } from "@/components/ui/card-stack";

const quotes = [
  { text: "We set it up on a Tuesday and stopped chasing invoices by Friday.", name: "Mara Lindqvist", role: "Operations, Fieldnote" },
  { text: "My team finally looks at the same numbers I do.", name: "Dev Anand", role: "Founder, Saltbox" },
  { text: "It replaced four spreadsheets and one very long meeting.", name: "Chloe Martin", role: "Finance, Oakline" },
  { text: "The first tool nobody asked me to explain twice.", name: "Sam Okoro", role: "IT, Brightwater" },
];

export default function CardStackDemo() {
  return (
    <CardStack label="Customer quotes" className="h-64">
      {quotes.map((q) => (
        <figure key={q.name} className="flex h-full flex-col justify-between p-7">
          <blockquote className="display text-2xl leading-tight">{q.text}</blockquote>
          <figcaption className="text-sm">
            <span className="font-medium">{q.name}</span>
            <span className="block text-muted">{q.role}</span>
          </figcaption>
        </figure>
      ))}
    </CardStack>
  );
}
