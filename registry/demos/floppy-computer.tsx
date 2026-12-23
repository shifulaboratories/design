import { FloppyComputer } from "@/components/ui/floppy-computer";

const disks = [
  { label: "Studio", text: "Four people in a room above a bakery.\n\nWe design and build tools that teams open every day, and we stay until they work.", href: "#studio" },
  { label: "Harbour CRM", text: "A sales desk for a ferry company.\n\n12 screens, 9 weeks.\nQuotes now go out the same day, not the same week.", href: "#harbour-crm" },
  { label: "Field notes", text: "What we learned from sitting next to dispatchers for a month:\n\n- nobody reads the manual\n- everybody prints the map", href: "#field-notes" },
  { label: "Contact", text: "Write to hello@example.com\n\nWe answer within a day. Bring a messy spreadsheet, we like those.", href: "#contact" },
];

export default function FloppyComputerDemo() {
  return <FloppyComputer disks={disks} sound />;
}
