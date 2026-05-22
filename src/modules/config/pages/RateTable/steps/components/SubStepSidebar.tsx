import { Button } from '@/components/ui/Button';
import { CheckCircle2 } from 'lucide-react';
import { clsx } from 'clsx';

import type { SubStepSidebarProps } from '../../../../types/RateTable/UploadDataStep.types';

export default function SubStepSidebar({ subSteps, activeSubStep, visitedSteps, onStepClick }: SubStepSidebarProps) {
    return (
        <div className="w-full lg:w-64 lg:shrink-0">
            <div className="sticky top-6">
                <div className="flex flex-col gap-1">
                    {subSteps.map((step, index) => {
                        const isActive = index === activeSubStep;
                        const isCompleted = visitedSteps.includes(step.id) && index < activeSubStep;
                        const Icon = step.icon;

                        return (
                            <Button
                                key={step.id}
                                variant="ghost"
                                onClick={() => {
                                    if (visitedSteps.includes(step.id)) {
                                        onStepClick(index);
                                    }
                                }}
                                disabled={!visitedSteps.includes(step.id)}
                                className={clsx(
                                    'relative w-full text-left group transition-all duration-300 rounded-xl p-3 flex items-center gap-3 h-auto',
                                    isActive
                                        ? 'bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800'
                                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40 border border-transparent',
                                    visitedSteps.includes(step.id) ? 'cursor-pointer' : 'cursor-default opacity-50'
                                )}
                            >
                                <div
                                    className={clsx(
                                        'w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300 shrink-0',
                                        isActive
                                            ? 'bg-primary-500 text-white shadow-md'
                                            : isCompleted
                                                ? 'bg-emerald-500 text-white'
                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                                    )}
                                >
                                    {isCompleted ? (
                                        <CheckCircle2 className="w-4.5 h-4.5" />
                                    ) : (
                                        <Icon className="w-4.5 h-4.5" />
                                    )}
                                </div>

                                <div className="flex flex-col flex-1 min-w-0 gap-0.5">
                                    <span
                                        className={clsx(
                                            'text-xs font-bold uppercase tracking-wide transition-colors duration-300',
                                            isActive ? 'text-primary-600 dark:text-primary-400' : 'text-slate-600 dark:text-slate-400'
                                        )}
                                    >
                                        {step.label}
                                    </span>
                                    <span className="text-[11px] text-slate-500 dark:text-slate-500 font-medium truncate leading-tight">
                                        {step.description}
                                    </span>
                                </div>

                                {isActive && (
                                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-0.5 h-4 bg-primary-500 rounded-l-full" />
                                )}
                            </Button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
