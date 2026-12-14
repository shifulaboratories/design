import { Droplets, Flame, ShowerHead, Wrench } from "lucide-react";
import { ServicePicker } from "@/components/ui/service-picker";

export default function ServicePickerDemo() {
  return (
    <ServicePicker
      defaultValue="leak"
      services={[
        { id: "leak", name: "Leak or burst pipe", icon: <Droplets />, price: "From $129", next: "Today 2–4 PM", urgent: true },
        { id: "drain", name: "Blocked drain", icon: <ShowerHead />, price: "From $99", next: "Tomorrow 8 AM" },
        { id: "heater", name: "Water heater", icon: <Flame />, price: "Free estimate", next: "Thu 10 AM" },
        { id: "other", name: "Something else", icon: <Wrench />, price: "We'll call you back", next: "Within 1 hour" },
      ]}
    />
  );
}
