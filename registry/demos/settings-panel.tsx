import { SettingsPanel } from "@/components/ui/settings-panel";

const regions = [
  { label: "EU (Frankfurt)", value: "eu-central" },
  { label: "US East (Virginia)", value: "us-east" },
  { label: "Asia Pacific (Singapore)", value: "ap-southeast" },
];

export default function SettingsPanelDemo() {
  return (
    <SettingsPanel
      sections={[
        {
          title: "Project",
          description: "How this project is named and where its builds and data live.",
          rows: [
            { id: "name", label: "Project name", help: "Shown in the dashboard and in deploy emails.", control: { type: "text", value: "storefront-web" } },
            {
              id: "domain",
              label: "Preview domain",
              help: "Every branch deploy gets a subdomain here.",
              control: { type: "text", value: "storefront", prefix: "https://", suffix: ".tidepool.app" },
            },
            { id: "region", label: "Default region", help: "Functions and the edge cache start here.", control: { type: "select", value: "eu-central", options: regions } },
          ],
        },
        {
          title: "Deploys",
          description: "What happens when someone pushes to the repository.",
          rows: [
            { id: "auto", label: "Auto-deploy main", help: "Ship every merge to production after checks pass.", control: { type: "switch", value: true } },
            { id: "previews", label: "Branch previews", help: "Build a preview for each pull request.", control: { type: "switch", value: false } },
            {
              id: "retention",
              label: "Keep old builds",
              help: "Older builds are removed and can no longer be rolled back to.",
              control: {
                type: "segmented",
                value: "30",
                options: [
                  { label: "7 days", value: "7" },
                  { label: "30 days", value: "30" },
                  { label: "90 days", value: "90" },
                ],
              },
            },
          ],
        },
      ]}
    />
  );
}
