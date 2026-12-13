import { TaskRows } from "@/components/ui/task-rows";

export default function TaskRowsDemo() {
  return (
    <TaskRows
      tasks={[
        {
          title: "Audit page speed",
          meta: "14 pages",
          status: "done",
          steps: [
            { title: "Compressed hero images", meta: "−1.2 MB" },
            { title: "Deferred chat widget", meta: "−180 ms" },
          ],
        },
        { title: "Rewrite meta descriptions", meta: "9 of 14", status: "running", progress: 64 },
        { title: "Submit sitemap", status: "failed", steps: [{ title: "Search Console token expired", meta: "401" }] },
        { title: "Post launch note", meta: "2 drafts", status: "queued" },
      ]}
    />
  );
}
