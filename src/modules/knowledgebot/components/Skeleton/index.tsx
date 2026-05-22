/**
 * Skeleton Loading Components for KnowledgeBot module
 * Provides visual feedback during data loading
 */
import React from 'react'

interface SkeletonProps {
    className?: string
}

// Base skeleton element with shimmer animation
export const Skeleton: React.FC<SkeletonProps> = ({ className = '' }) => (
    <div
        className={`animate-pulse bg-slate-200 dark:bg-slate-700 rounded ${className}`}
    />
)

// Skeleton for stat cards on dashboard
export const StatCardSkeleton: React.FC = () => (
    <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-slate-200 dark:border-slate-700">
        <div className="flex items-start justify-between">
            <div className="flex-1">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-16 mb-1" />
                <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-12 w-12 rounded-xl" />
        </div>
    </div>
)

// Skeleton for dashboard stats grid
export const DashboardStatsSkeleton: React.FC = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
            <StatCardSkeleton key={i} />
        ))}
    </div>
)

// Skeleton for quick action cards
export const QuickActionsSkeleton: React.FC = () => (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
            <div
                key={i}
                className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-slate-200 dark:border-slate-700"
            >
                <div className="flex items-start gap-4">
                    <Skeleton className="h-12 w-12 rounded-xl shrink-0" />
                    <div className="flex-1">
                        <Skeleton className="h-5 w-32 mb-2" />
                        <Skeleton className="h-4 w-48" />
                    </div>
                </div>
            </div>
        ))}
    </div>
)

// Skeleton for table rows
export const TableRowSkeleton: React.FC<{ columns?: number }> = ({
    columns = 5,
}) => (
    <div className="p-4 flex items-center gap-4 border-b border-slate-200 dark:border-slate-700">
        {Array.from({ length: columns }).map((_, i) => (
            <Skeleton
                key={i}
                className={`h-5 ${i === 0 ? 'w-48' : i === columns - 1 ? 'w-20' : 'w-24'}`}
            />
        ))}
    </div>
)

// Skeleton for table
export const TableSkeleton: React.FC<{ rows?: number; columns?: number }> = ({
    rows = 5,
    columns = 5,
}) => (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        {/* Header */}
        <div className="p-4 flex items-center gap-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
            {Array.from({ length: columns }).map((_, i) => (
                <Skeleton key={i} className="h-4 w-24" />
            ))}
        </div>
        {/* Rows */}
        {Array.from({ length: rows }).map((_, i) => (
            <TableRowSkeleton key={i} columns={columns} />
        ))}
    </div>
)

// Skeleton for category list items
export const CategoryItemSkeleton: React.FC = () => (
    <div className="p-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-4">
            <Skeleton className="h-10 w-10 rounded-xl" />
            <div>
                <Skeleton className="h-5 w-32 mb-2" />
                <Skeleton className="h-4 w-48" />
            </div>
        </div>
        <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-8 rounded-lg" />
            <Skeleton className="h-8 w-8 rounded-lg" />
        </div>
    </div>
)

// Skeleton for categories list
export const CategoriesListSkeleton: React.FC<{ count?: number }> = ({
    count = 5,
}) => (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        {Array.from({ length: count }).map((_, i) => (
            <CategoryItemSkeleton key={i} />
        ))}
    </div>
)

// Skeleton for chart/graph card
export const ChartSkeleton: React.FC = () => (
    <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
        <Skeleton className="h-6 w-40 mb-4" />
        <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
                <div key={i}>
                    <div className="flex justify-between mb-1">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-4 w-16" />
                    </div>
                    <Skeleton className="h-2 w-full rounded-full" />
                </div>
            ))}
        </div>
    </div>
)

// Skeleton for performance metrics cards
export const MetricCardSkeleton: React.FC = () => (
    <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-3 mb-4">
            <Skeleton className="h-5 w-5 rounded" />
            <Skeleton className="h-6 w-32" />
        </div>
        <div className="text-center py-4">
            <Skeleton className="h-12 w-24 mx-auto mb-2" />
            <Skeleton className="h-4 w-32 mx-auto" />
        </div>
    </div>
)

export default Skeleton
