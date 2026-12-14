import { PipelineBoard } from "@/components/ui/pipeline-board";

export default function PipelineBoardDemo() {
  return (
    <PipelineBoard
      lateAfter={30}
      activeColumn={2}
      className="max-w-5xl"
      columns={[
        {
          title: "Lead",
          count: 74,
          total: "$1.18M",
          items: [
            { name: "Ines Okafor", amount: "$14,200", age: 2 },
            { name: "Theo Brandt", amount: "$9,800", age: 6 },
          ],
        },
        {
          title: "Site survey",
          count: 52,
          total: "$964K",
          items: [
            { name: "Priya Raman", amount: "$21,400", age: 11 },
            { name: "Jonah Weller", amount: "$17,600", age: 34 },
          ],
        },
        {
          title: "Permit",
          count: 38,
          total: "$802K",
          items: [
            { name: "Lena Lindqvist", amount: "$26,900", age: 47 },
            { name: "Marco Esposito", amount: "$12,300", age: 18 },
          ],
        },
        {
          title: "Install",
          count: 21,
          total: "$455K",
          items: [
            { name: "Dana Whitfield", amount: "$19,750", age: 9 },
            { name: "Sam Achebe", amount: "$23,100", age: 4 },
          ],
        },
        {
          title: "Energized",
          count: 63,
          total: "$1.31M",
          tone: "success",
          items: [
            { name: "Ruth Calloway", amount: "$18,600", done: true },
            { name: "Kenji Mori", amount: "$15,250", done: true },
          ],
        },
      ]}
    />
  );
}
