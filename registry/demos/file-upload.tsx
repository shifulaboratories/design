"use client";

import { FileUpload } from "@/components/ui/file-upload";

// Fakes an upload with progress; files with "fail" in the name error out so you can try Retry.
function fakeUpload(file: File, onProgress: (p: number) => void) {
  return new Promise<void>((resolve, reject) => {
    let p = 0;
    const t = setInterval(() => {
      p += 12 + Math.random() * 18;
      onProgress(p);
      if (p >= 100) {
        clearInterval(t);
        if (/fail/i.test(file.name)) reject(new Error("Network dropped. Try again."));
        else resolve();
      }
    }, 250);
  });
}

export default function FileUploadDemo() {
  return (
    <div className="w-full max-w-lg">
      <FileUpload
        label="Attach your brief"
        description="Process maps, screenshots or an RFP."
        accept=".pdf,.docx,.csv,image/*"
        maxSize={10 * 1024 * 1024}
        maxFiles={4}
        upload={fakeUpload}
        defaultItems={[
          { id: "1", name: "current-lead-flow.pdf", size: 1_840_000, type: "application/pdf", status: "done", progress: 100 },
          { id: "2", name: "pipeline-export.csv", size: 412_000, type: "text/csv", status: "uploading", progress: 64 },
          { id: "3", name: "screen-recording.mov", size: 48_200_000, type: "video/quicktime", status: "error", error: "Not an accepted type (PDF, DOCX, CSV, IMAGE)" },
        ]}
      />
    </div>
  );
}
