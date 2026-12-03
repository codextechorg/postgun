import { Card, Skeleton } from "@/components/ui";

// Every app route renders dynamically against the database, so show the page's shape while it loads.
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="space-y-10">
      <div className="space-y-3">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Card className="grid grid-cols-2 gap-6 p-5 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="min-w-0 space-y-2">
            <Skeleton className="h-3.5 w-20 max-w-full" />
            <Skeleton className="h-7 w-16 max-w-full" />
          </div>
        ))}
      </Card>
      <Card className="divide-y divide-rule overflow-hidden">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center justify-between gap-6 px-5 py-4">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
        ))}
      </Card>
    </div>
  );
}
