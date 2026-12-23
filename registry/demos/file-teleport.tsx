"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { FileTeleport } from "@/components/ui/file-teleport";

export default function FileTeleportDemo() {
  const [progress, setProgress] = React.useState(0);
  const [failed, setFailed] = React.useState(false);
  const [bad, setBad] = React.useState(false);
  React.useEffect(() => {
    if (failed || progress >= 100) return;
    const timer = setTimeout(() => {
      if (bad && progress > 55) setFailed(true);
      else setProgress(Math.min(100, progress + 2 + ((progress * 3) % 5)));
    }, 150);
    return () => clearTimeout(timer);
  }, [progress, failed, bad]);
  const start = (breaks: boolean) => {
    setBad(breaks);
    setFailed(false);
    setProgress(0);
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
