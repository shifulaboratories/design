import { KanbanBoard } from "@/components/ui/kanban-board";

export default function KanbanBoardDemo() {
  return (
    <div className="w-full overflow-x-auto">
    <KanbanBoard
      className="min-w-[640px]"
      columns={[
        { id: "intake", title: "Intake", total: "$1.41M", items: [
          { id: "1", title: "Ada Park", meta: "$8,300", age: "2d" },
          { id: "2", title: "Sam Dhillon", meta: "$15,000", age: "4d" },
          { id: "3", title: "Rosa Romero", meta: "$6,800", age: "5d" },
        ] },
        { id: "work", title: "In progress", total: "$7.60M", items: [
          { id: "4", title: "Lee Okafor", meta: "$41,600", age: "12d" },
          { id: "5", title: "Ben Bennett", meta: "$18,600", age: "6d" },
          { id: "6", title: "Kenji Tran", meta: "$9,900", age: "31d", flag: "late" },
        ] },
        { id: "review", title: "Review", total: "$3.26M", items: [
          { id: "7", title: "Marta Alvarez", meta: "$33,200", age: "41d", flag: "late" },
          { id: "8", title: "Jun Kim", meta: "$13,300", age: "3d" },
        ] },
        { id: "done", title: "Done", total: "$1.15M", items: [
          { id: "9", title: "Mia Shah", meta: "$24,900", flag: "done" },
          { id: "10", title: "Ola Morales", meta: "$41,600", flag: "done" },
        ] },
      ]}
    />
    </div>
  );
}
