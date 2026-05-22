/**
 * Skeleton loader component for premium loading experience
 */
export const DetailSkeleton: React.FC = () => (
  <div className="animate-pulse space-y-8">
    {/* Header skeleton */}
    <div className="flex items-start gap-4">
      <div className="w-10 h-10 bg-slate-200 dark:bg-slate-700 rounded-xl" />
      <div className="flex-1 space-y-3">
        <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded-lg w-64" />
        <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-48" />
      </div>
      <div className="flex gap-2">
        <div className="h-10 w-28 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        <div className="h-10 w-28 bg-slate-200 dark:bg-slate-700 rounded-xl" />
      </div>
    </div>

    <div className="grid xl:grid-cols-3 gap-6">
      {/* Main content skeleton */}
      <div className="xl:col-span-2 space-y-4">
        <div className="h-14 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        <div className="h-64 bg-slate-200 dark:bg-slate-700 rounded-2xl" />
        <div className="h-48 bg-slate-200 dark:bg-slate-700 rounded-2xl" />
      </div>
      {/* Sidebar skeleton */}
      <div className="space-y-4">
        <div className="h-72 bg-slate-200 dark:bg-slate-700 rounded-2xl" />
        <div className="h-48 bg-slate-200 dark:bg-slate-700 rounded-2xl" />
      </div>
    </div>
  </div>
);
