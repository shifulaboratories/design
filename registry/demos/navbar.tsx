import { Navbar } from "@/components/ui/navbar";

const links = [
  { label: "Method", href: "#" },
  { label: "Properties", href: "#" },
  { label: "Notes", href: "#" },
  { label: "About", href: "#" },
];

export default function NavbarDemo() {
  return (
    <div className="flex flex-col gap-8 pb-6">
      <Navbar brand="SHIFU LABS" links={links} cta={{ label: "Get in touch", href: "#" }} />
      <Navbar floating brand="Acme Studio" links={links} cta={{ label: "Book a call", href: "#" }} />
    </div>
  );
}
