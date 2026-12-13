import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default function CardDemo() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <div className="flex items-center justify-between">
          <p className="label text-muted">Property · Rung 2</p>
          <Badge tone="success" dot>Live</Badge>
        </div>
        <CardTitle className="mt-2 text-xl">PrivateEquity.Tools</CardTitle>
        <CardDescription>The PE operating stack, ranked, with a named default for every job.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-3 text-center">
          {[["142", "Tools"], ["18", "Jobs"], ["6", "Defaults"]].map(([n, l]) => (
            <div key={l} className="rounded-ui bg-surface-2 py-3">
              <p className="display text-xl">{n}</p>
              <p className="label text-muted">{l}</p>
            </div>
          ))}
        </div>
      </CardContent>
      <CardFooter className="justify-end">
        <Button variant="ghost" size="sm">Later</Button>
        <Button size="sm">Open</Button>
      </CardFooter>
    </Card>
  );
}
