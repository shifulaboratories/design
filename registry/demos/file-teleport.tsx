"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { FileTeleport } from "@/components/ui/file-teleport";

export default function FileTeleportDemo() {
  const [progress, setProgress] = React.useState(0);
  const [failed, setFailed] = React.useState(false);
  const [run, setRun] = React.useState({ breaks: false });
  React.useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => {
      const steps = Math.floor((Date.now() - started) / 150);
      // Uploads move in uneven steps.
      const next = Math.min(run.breaks ? 57 : 100, Math.max(0, Math.round(steps * 4 + Math.sin(steps * 2) * 1.5)));
      setProgress(next);
      if (next === 57 && run.breaks) setFailed(true);
      if (next === 100 || (next === 57 && run.breaks)) clearInterval(timer);
    }, 150);
    return () => clearInterval(timer);
  }, [run]);
  const start = (breaks: boolean) => {
    setFailed(false);
    setProgress(0);
    setRun({ breaks });
  };
  const busy = !failed && progress < 100;

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-6">
      <FileTeleport name="brand-film-final.mp4" size="248 MB" progress={progress} status={failed ? "error" : "uploading"} from="Your laptop" to="Shared drive" />
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="sm" disabled={busy} onClick={() => start(false)}>Upload again</Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => start(true)}>Upload and lose Wi-Fi</Button>
      </div>
    </div>
  );
}
