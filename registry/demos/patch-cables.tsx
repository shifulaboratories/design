import { PatchCables } from "@/components/ui/patch-cables";

export default function PatchCablesDemo() {
  return (
    <div className="w-full max-w-3xl">
      <PatchCables
        label="Match spreadsheet columns to CRM fields"
        from={{
          title: "Your sheet",
          ports: [
            { id: "name", label: "Full name", detail: "Ana Ruiz" },
            { id: "mail", label: "E-mail", detail: "ana@form27.no" },
            { id: "company", label: "Org", detail: "Form 27" },
            { id: "value", label: "Budget", detail: "$48,000" },
            { id: "phone", label: "Mobile", detail: "+47 555 0148" },
          ],
        }}
        to={{
          title: "Your CRM",
          ports: [
            { id: "email", label: "Email" },
            { id: "contact", label: "Contact" },
            { id: "deal", label: "Deal size" },
            { id: "tel", label: "Phone" },
            { id: "account", label: "Company" },
          ],
        }}
        defaultLinks={{ name: "contact", mail: "email", value: "deal" }}
      />
      <p className="mt-6 text-center text-sm text-muted">Drag from any socket, or click two to join them.</p>
    </div>
  );
}
