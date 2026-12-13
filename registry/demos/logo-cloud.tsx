import { LogoCloud } from "@/components/ui/logo-cloud";

export default function LogoCloudDemo() {
  return (
    <LogoCloud
      label="Built with the library"
      items={["VentureCapital.Gold", "PrivateEquity.Tools", "Hired.tools", "Comms.Support", "Shifu Labs", "Notes"]}
    />
  );
}
