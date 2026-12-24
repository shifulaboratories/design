import { Flashlight404 } from "@/components/ui/flashlight-404";

export default function Flashlight404Demo() {
  return (
    <Flashlight404
      title="Nobody turned the lights on here"
      description="The page you want moved, or it never existed. Click to leave a lamp behind and have a look around."
      actions={[
        { label: "Back to the home page", href: "#home" },
        { label: "Search the site", href: "#search" },
      ]}
    />
  );
}
