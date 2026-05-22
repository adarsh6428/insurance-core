import React, { useRef, useState, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { parseReferenceId } from '@/utils/financeUtils';
import { useTranslation } from '@/context/LanguageContext';

interface ReferenceCellProps {
    referenceId: string;
    className?: string;
    excludeReferences?: string[]; // Array of reference values to exclude (e.g., current account/receipt ID)
}

export const ReferenceCell: React.FC<ReferenceCellProps> = ({ referenceId, className = '', excludeReferences = [] }) => {
    const { t } = useTranslation();
    const containerRef = useRef<HTMLDivElement>(null);
    const popoverRef = useRef<HTMLDivElement>(null);
    const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [alignRight, setAlignRight] = useState(false);
    const [showAbove, setShowAbove] = useState(false);
    const [isHovered, setIsHovered] = useState(false);

    // Format key for display (camelCase to Title Case)
    const formatKey = (key: string) => {
        return key
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, (str) => str.toUpperCase())
            .replace(/Id$/i, ' ID');
    };

    // Calculate positioning based on viewport space
    const calculatePosition = () => {
        if (containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;

            // Horizontal positioning
            // We need absolute coordinates relative to the viewport now (because of Portal with fixed position)
            // But 'fixed' uses viewport coordinates directly, which getBoundingClientRect returns.
            // So top/left will be based on rect.top/rect.left

            const spaceOnRight = viewportWidth - rect.right;
            const popoverWidth = 256; // w-64 = 16rem = 256px
            const safetyMargin = 16; // Extra padding to prevent edge clipping

            // Vertical positioning
            const spaceBelow = viewportHeight - rect.bottom;
            const spaceAbove = rect.top;
            const popoverHeight = 300; // Approximate max height for popover

            // If not enough space on right, align to right side instead
            setAlignRight(spaceOnRight < popoverWidth + safetyMargin);

            // If not enough space below, show above instead
            setShowAbove(spaceBelow < popoverHeight && spaceAbove > spaceBelow);
        }
    };

    // Recalculate position after popover is rendered
    useLayoutEffect(() => {
        if (isHovered) {
            calculatePosition();

            // Hide popover on scroll/resize to prevent detached visuals
            const handleReposition = () => {
                setIsHovered(false);
            };

            window.addEventListener('scroll', handleReposition, true);
            window.addEventListener('resize', handleReposition);

            return () => {
                window.removeEventListener('scroll', handleReposition, true);
                window.removeEventListener('resize', handleReposition);
            };
        }
    }, [isHovered]);

    // Intelligent positioning: detect available space and adjust popover alignment
    const handleMouseEnter = () => {
        if (closeTimeoutRef.current) {
            clearTimeout(closeTimeoutRef.current);
        }
        setIsHovered(true);
    };

    const handleMouseLeave = () => {
        closeTimeoutRef.current = setTimeout(() => {
            setIsHovered(false);
        }, 150);
    };

    const details = parseReferenceId(referenceId);
    let entries = Object.entries(details);

    // Filter out excluded references (e.g., current account/receipt being viewed)
    if (excludeReferences.length > 0) {
        entries = entries.filter(([_, value]) =>
            !excludeReferences.some(excludedRef =>
                value.toLowerCase() === excludedRef.toLowerCase()
            )
        );
    }

    if (entries.length === 0) {
        return <span className={`text-slate-500 ${className}`}>-</span>;
    }

    // If simple string was parsed as { id: '...' }
    if (entries.length === 1 && entries[0][0] === 'id') {
        return <span className={`font-mono ${className}`}>{entries[0][1]}</span>;
    }

    // Priority logic: Show non-receiptID references first, receiptID as second priority
    // Find first non-receiptID entry, or fall back to receiptID if that's all we have
    let primaryIndex = entries.findIndex(([key]) => key.toLowerCase() !== 'receiptid');
    if (primaryIndex === -1) {
        // All entries are receiptID, use first one
        primaryIndex = 0;
    }

    const [primaryKey, primaryValue] = entries[primaryIndex];
    const secondaryEntries = entries.filter((_, idx) => idx !== primaryIndex);

    return (
        <div
            ref={containerRef}
            className={`relative inline-flex items-center gap-2 ${className}`}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
        >
            {/* Primary Item (value above, label below) */}
            <div className="flex flex-col">
                <span className="font-mono text-sm text-slate-700 dark:text-slate-300 font-medium">
                    {primaryValue}
                </span>
                <span className="text-2xs uppercase text-slate-400 dark:text-slate-500 font-semibold tracking-wider leading-none mt-0.5">
                    {formatKey(primaryKey)}
                </span>
            </div>

            {/* Secondary Items Indicator */}
            {secondaryEntries.length > 0 && (
                <div className="flex items-center justify-center h-5 px-1.5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-2xs font-bold rounded-md border border-slate-200 dark:border-slate-700 cursor-help transition-colors">
                    +{secondaryEntries.length}
                </div>
            )}

            {/* Popover for all details - Using Portal to ensure it floats above everything */}
            {secondaryEntries.length > 0 && isHovered && createPortal(

                <div
                    ref={popoverRef}
                    onMouseEnter={handleMouseEnter}
                    onMouseLeave={handleMouseLeave}
                    className={`fixed z-[9999] w-64 rounded-xl bg-white dark:bg-slate-800 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.15)] dark:shadow-[0_10px_40px_-10px_rgba(0,0,0,0.5)] border border-slate-100 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-200 overflow-hidden flex flex-col`}
                    style={{
                        // Calculate exact alignment using bottom/top anchors
                        ...(showAbove ? {
                            bottom: window.innerHeight - (containerRef.current?.getBoundingClientRect().top || 0) + 8,
                            top: 'auto'
                        } : {
                            top: (containerRef.current?.getBoundingClientRect().bottom || 0) + 8
                        }),
                        left: alignRight
                            ? (containerRef.current?.getBoundingClientRect().right || 0) - 256
                            : (containerRef.current?.getBoundingClientRect().left || 0),
                        maxWidth: 'min(16rem, calc(100vw - 2rem))',
                        maxHeight: 'min(18.75rem, 50vh)',
                    }}
                >
                    {/* Header - Minimalist */}
                    <div className="px-4 py-3 bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-700">
                        <span className="text-2xs font-bold tracking-widest text-slate-400 dark:text-slate-500 uppercase">
                            {t('common.referenceDetails', 'Reference Details')}
                        </span>
                    </div>

                    {/* Content - Clean List */}
                    <div className="p-2 space-y-0.5 overflow-y-auto scrollbar-thin">
                        {entries.map(([key, value]) => (
                            <div key={key} className="flex flex-col px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors group">
                                <span className="text-2xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-0.5">
                                    {formatKey(key)}
                                </span>
                                <span className="text-sm font-mono font-medium text-slate-700 dark:text-slate-200 break-all">
                                    {value}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};
