import { FileDrawer } from "@/components/ui/file-drawer";

const Page = ({ title, meta, rows }: { title: string; meta: string; rows: [string, string][] }) => (
  <>
    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
      <h3 className="text-xl font-semibold">{title}</h3>
      <p className="text-sm text-muted">{meta}</p>
    </div>
    <dl className="mt-4 divide-y divide-border">
      {rows.map(([name, value]) => (
        <div key={name} className="flex justify-between gap-4 py-2.5 text-sm">
          <dt className="min-w-0">{name}</dt>
          <dd className="text-right font-medium tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  </>
);

const folders = [
  { label: "Contract", content: <Page title="Service agreement" meta="Signed 4 March" rows={[["Term", "24 months"], ["Notice", "60 days"], ["Renews", "4 March 2028"], ["Signed by", "Ines Duarte"]]} /> },
  { label: "Invoices", content: <Page title="Invoices" meta="2 open" rows={[["INV-0318, June", "$8,400"], ["INV-0302, May", "$8,400"], ["INV-0287, April", "Paid"], ["INV-0271, March", "Paid"]]} /> },
  { label: "People", content: <Page title="Who to call" meta="4 contacts" rows={[["Ines Duarte", "Signs things"], ["Tom Okafor", "Runs the project"], ["Mei Lindqvist", "Pays invoices"], ["Raf Costa", "Fixes logins"]]} /> },
  { label: "Notes", content: <Page title="Call notes" meta="Last call 11 June" rows={[["Wants a second site by autumn", "11 June"], ["New logo is on its way", "28 May"], ["Happy with the handover", "9 May"]]} /> },
];

export default function FileDrawerDemo() {
  return <FileDrawer label="Client file" drawer="Harbour Dental" folders={folders} defaultIndex={1} />;
}
