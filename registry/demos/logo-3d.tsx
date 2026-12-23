"use client";
import * as React from "react";
import { Logo3d } from "@/components/ui/logo-3d";
import { SegmentedControl } from "@/components/ui/tabs";

const mark = "M42 0h16v34l24-24 11 11-24 24h31v16H69l24 24-11 11-24-24v32H42V68L18 92 7 81l24-24H0V42h31L7 18 18 7l24 24z";

export default function Logo3dDemo() {
  const [finish, setFinish] = React.useState<"satin" | "metal">("satin");
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-2">
      <Logo3d path={mark} viewBox="0 0 100 100" finish={finish} />
      <SegmentedControl
        value={finish}
        onValueChange={setFinish}
        options={[
          { value: "satin", label: "Satin" },
          { value: "metal", label: "Metal" },
        ]}
      />
    </div>
  );
}
