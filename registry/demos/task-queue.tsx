import { TaskQueue } from "@/components/ui/task-queue";

export default function TaskQueueDemo() {
  return (
    <TaskQueue
      title="Next up"
      me="Ana Ruiz"
      team={["Ana Ruiz", "Jonah Patel", "Mei Lin"]}
      tasks={[
        { id: "1", title: "Chase overdue rent", record: "Unit 4B · Elm Court", assignee: "Ana Ruiz", due: "3d late", dueTone: "overdue", priority: "high" },
        { id: "2", title: "Book boiler service", record: "Harbor Lofts · Block C", assignee: "Jonah Patel", due: "Today", dueTone: "today", priority: "high" },
        { id: "3", title: "Send lease renewal offer", record: "Unit 12 · Linden Row", assignee: "Ana Ruiz", due: "Today", dueTone: "today", priority: "medium" },
        { id: "4", title: "Move-out inspection", record: "Unit 7A · Elm Court", assignee: "Mei Lin", due: "Thu", priority: "medium" },
        { id: "5", title: "Approve gutter quote", record: "Oakridge Townhomes", assignee: "Ana Ruiz", due: "Fri", priority: "low", done: true },
        { id: "6", title: "Renew landscaping contract", record: "Portfolio-wide", assignee: "Sam Okoye", due: "Dec 30", priority: "low" },
      ]}
    />
  );
}
