import { FoldingLoader } from "@/components/ui/folding-loader";

export default function FoldingLoaderDemo() {
  return <FoldingLoader size="lg" steps={["Reading 214 invoices", "Matching payments", "Checking the odd ones", "Writing your summary"]} />;
}
