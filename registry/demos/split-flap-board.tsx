"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { SplitFlapBoard } from "@/components/ui/split-flap-board";

const updates = [
  [
    { time: "09:30", client: "Northwind", status: "Boarding" },
    { time: "11:00", client: "Halden Legal", status: "On time" },
    { time: "13:45", client: "Brightpath", status: "On time" },
    { time: "16:15", client: "Okafor & Co", status: "Delayed" },
  ],
  [
    { time: "11:00", client: "Halden Legal", status: "Boarding" },
    { time: "13:45", client: "Brightpath", status: "On time" },
    { time: "16:40", client: "Okafor & Co", status: "On time" },
    { time: "17:30", client: "Marlow Dental", status: "New" },
  ],
];

export default function SplitFlapBoardDemo() {
  const [index, setIndex] = React.useState(0);
  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-6">
      <SplitFlapBoard
        caption="Today's kickoff calls"
        columns={[
          { key: "time", label: "Time", length: 5 },
          { key: "client", label: "Client", length: 13 },
          { key: "status", label: "Status", length: 8 },
        ]}
        rows={updates[index]}
      />
      <Button variant="outline" onClick={() => setIndex((i) => (i + 1) % updates.length)}>
        Update the board
      </Button>
    </div>
  );
}
