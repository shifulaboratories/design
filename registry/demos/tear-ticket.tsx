"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { TearTicket } from "@/components/ui/tear-ticket";

export default function TearTicketDemo() {
  const [ticket, setTicket] = React.useState(1);
  const [torn, setTorn] = React.useState(false);
  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-8 py-6">
      <TearTicket
        key={ticket}
        label="Tear off the stub to check in"
        tornLabel="Checked in. Enjoy the show."
        onTear={() => setTorn(true)}
        stubClassName="bg-accent text-accent-foreground bg-none"
        stub={
          <span className="flex h-full flex-col justify-between">
            <span className="text-sm font-medium">Admit one</span>
            <span>
              <span className="display block text-4xl">B14</span>
              <span className="mt-1 block text-sm">Row B, seat 14</span>
            </span>
          </span>
        }
      >
        <p className="text-sm text-muted">Friday, January 30</p>
        <p className="display mt-2 text-3xl">Night Swim, live</p>
        <div className="mt-8 flex gap-8 text-sm">
          <p>
            <span className="block text-muted">Doors</span> 7:30 PM
          </p>
          <p>
            <span className="block text-muted">Venue</span> Harbor Hall
          </p>
        </div>
      </TearTicket>
      <div className="flex h-10 items-center text-sm text-muted">
        {torn ? (
          <Button
            variant="outline"
            onClick={() => {
              setTorn(false);
              setTicket(ticket + 1);
            }}
          >
            Print another
          </Button>
        ) : (
          "Pull the stub to check in"
        )}
      </div>
    </div>
  );
}
