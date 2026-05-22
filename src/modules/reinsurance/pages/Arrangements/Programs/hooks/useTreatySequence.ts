/**
 * useTreatySequence - Hook for managing treaty sequence logic
 * Handles drag and drop, treaty mapping, field updates, and visibility rules
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { useTreatiesForProgram } from './useTreatiesForProgram';
import type {
    TreatyFieldVisibility,
    TreatyMappingFormData,
    TreatyMappingItem,
} from '../types';
import { TREATY_TYPE_CODES } from '../types';

// Auto-scroll configuration
const SCROLL_ZONE_HEIGHT = 80; // pixels from edge to trigger scroll
const SCROLL_SPEED = 8; // pixels per frame

interface UseTreatySequenceProps {
    formData: TreatyMappingFormData;
    onUpdateField: <K extends keyof TreatyMappingFormData>(
        field: K,
        value: TreatyMappingFormData[K]
    ) => void;
}

/**
 * Get field visibility configuration based on treaty type code
 */
export function getFieldVisibility(treatyTypeCode: string): TreatyFieldVisibility {
    const isQuotaShareOrObligatory =
        treatyTypeCode === TREATY_TYPE_CODES.QUOTA_SHARE ||
        treatyTypeCode === TREATY_TYPE_CODES.OBLIGATORY ||
        treatyTypeCode === TREATY_TYPE_CODES.FAC_OBLIGATORY;
    const isNetRetention = treatyTypeCode === TREATY_TYPE_CODES.NET_RETENTION;
    const isSurplus = treatyTypeCode === TREATY_TYPE_CODES.SURPLUS;

    return {
        showCessionPercentage: isQuotaShareOrObligatory || isNetRetention,
        showMaxCessionLimit: isQuotaShareOrObligatory,
        showRetentionAmount: isNetRetention,
        showRetentionType: false, // Not shown for any of the specified types
        showSurplusLineSize: isSurplus,
        showNoOfLines: isSurplus,
        showSurplusTotalCapacity: isSurplus,
    };
}

/**
 * Calculate surplus total capacity from line size and number of lines
 */
export function calculateSurplusTotalCapacity(
    lineSize: number | null,
    lines: number | null
): number | null {
    const result = (lineSize ?? 0) * (lines ?? 0);
    return result || null;
}

/**
 * Determine treaty type (proportional/non-proportional) from treaty type code
 */
export function getTreatyType(treatyTypeCode: string | undefined): string {
    if (!treatyTypeCode) return 'non_proportional';

    const lowerCode = treatyTypeCode.toLowerCase();
    if (
        lowerCode.includes('prop') ||
        treatyTypeCode === 'QS' ||
        treatyTypeCode === TREATY_TYPE_CODES.SURPLUS
    ) {
        return 'proportional';
    }
    return 'non_proportional';
}

/**
 * Get unique key for a treaty (treatyid or fallback to treatycode)
 */
export function getTreatyKey(treaty: { treatyid: string; treatycode: string }): string {
    return treaty.treatyid || treaty.treatycode;
}

/**
 * Validation error for a single treaty
 */
export interface TreatyValidationError {
    treatyId: string;
    treatyCode: string;
    fields: Record<string, string>;
}

/**
 * Validate treaty fields based on treaty type
 * - Quota Share, Obligatory, Fac Obligatory: cession % required, max cession limit optional
 * - Surplus: all fields required (line size, no of lines)
 * - Net Retention: at least one of cession % or max cession limit required
 */
export function validateTreatyFields(treaty: TreatyMappingItem): Record<string, string> {
    const errors: Record<string, string> = {};
    const { treatyTypeCode } = treaty;

    const isQuotaShareOrObligatory =
        treatyTypeCode === TREATY_TYPE_CODES.QUOTA_SHARE ||
        treatyTypeCode === TREATY_TYPE_CODES.OBLIGATORY ||
        treatyTypeCode === TREATY_TYPE_CODES.FAC_OBLIGATORY;

    const isNetRetention = treatyTypeCode === TREATY_TYPE_CODES.NET_RETENTION;
    const isSurplus = treatyTypeCode === TREATY_TYPE_CODES.SURPLUS;

    if (isQuotaShareOrObligatory) {
        // Cession % is required
        if (treaty.cessionpercentage === null || treaty.cessionpercentage === undefined) {
            errors.cessionpercentage = 'Cession % is required';
        }
        // Max cession limit is optional - no validation needed
    }

    if (isSurplus) {
        // All surplus fields are required
        if (treaty.surpluslinesize === null || treaty.surpluslinesize === undefined) {
            errors.surpluslinesize = 'Line Size is required';
        }
        if (treaty.nooflines === null || treaty.nooflines === undefined) {
            errors.nooflines = 'No. of Lines is required';
        }
    }

    if (isNetRetention) {
        // At least one of cession % or max cession limit is required
        const hasCessionPercentage =
            treaty.cessionpercentage !== null && treaty.cessionpercentage !== undefined;
        const hasMaxCessionLimit =
            treaty.maxcessionlimit !== null && treaty.maxcessionlimit !== undefined;

        if (!hasCessionPercentage && !hasMaxCessionLimit) {
            errors.cessionpercentage = 'Either Cession % or Max Cession Limit is required';
            errors.maxcessionlimit = 'Either Cession % or Max Cession Limit is required';
        }
    }

    return errors;
}

/**
 * Validate all treaties in the sequence step
 * Returns array of treaty validation errors
 */
export function validateAllTreaties(treaties: TreatyMappingItem[]): TreatyValidationError[] {
    const allErrors: TreatyValidationError[] = [];

    for (const treaty of treaties) {
        const fieldErrors = validateTreatyFields(treaty);
        if (Object.keys(fieldErrors).length > 0) {
            allErrors.push({
                treatyId: treaty.treatyId,
                treatyCode: treaty.treatyCode,
                fields: fieldErrors,
            });
        }
    }

    return allErrors;
}

/**
 * Create initial treaty mapping item with null cession fields
 */
export function createTreatyMappingItem(
    treaty: {
        treatyid: string;
        treatycode: string;
        treatyname: string;
        treatytypecode?: string;
    },
    sequence: number
): TreatyMappingItem {
    const treatyKey = getTreatyKey(treaty);
    return {
        id: treatyKey,
        treatyId: treatyKey,
        treatyCode: treaty.treatycode,
        treatyName: treaty.treatyname,
        treatyType: getTreatyType(treaty.treatytypecode),
        treatyTypeCode: treaty.treatytypecode || '',
        sequence,
        cessionpercentage: null,
        mincessionlimit: null,
        maxcessionlimit: null,
        retentionamount: null,
        surpluslinesize: null,
        nooflines: null,
        retentiontype: null,
        surplustotalcapacity: null,
    };
}

/**
 * Hook for managing treaty sequence step logic
 */
export function useTreatySequence({
    formData,
    onUpdateField,
}: UseTreatySequenceProps) {
    const { treaties: allTreaties, isLoading } = useTreatiesForProgram();
    const [dragIndex, setDragIndex] = useState<number | null>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const scrollAnimationRef = useRef<number | null>(null);

    // Build treaties array from selectedTreatyIds when entering this step
    useEffect(() => {
        if (allTreaties.length > 0 && formData.selectedTreatyIds.length > 0) {
            const currentIds = formData.treaties.map((t) => t.treatyId);
            const selectedIds = formData.selectedTreatyIds;

            const needsRebuild =
                currentIds.length !== selectedIds.length ||
                !selectedIds.every((id) => currentIds.includes(id));

            if (needsRebuild) {
                const mappedTreaties: TreatyMappingItem[] = formData.selectedTreatyIds
                    .map((selectedKey, index) => {
                        const treaty = allTreaties.find(
                            (t) => getTreatyKey(t) === selectedKey
                        );
                        if (!treaty) return null;
                        return createTreatyMappingItem(treaty, index + 1);
                    })
                    .filter((t): t is TreatyMappingItem => t !== null);

                onUpdateField('treaties', mappedTreaties);
            }
        }
    }, [allTreaties, formData.selectedTreatyIds, formData.treaties, onUpdateField]);

    const handleDragStart = useCallback((index: number) => {
        setDragIndex(index);
    }, []);

    const handleDragEnter = useCallback(
        (index: number) => {
            if (dragIndex === null || dragIndex === index) return;

            const newTreaties = [...formData.treaties];
            const draggedItem = newTreaties[dragIndex];

            newTreaties.splice(dragIndex, 1);
            newTreaties.splice(index, 0, draggedItem);

            const resequenced = newTreaties.map((treaty, idx) => ({
                ...treaty,
                sequence: idx + 1,
            }));

            onUpdateField('treaties', resequenced);
            setDragIndex(index);
        },
        [dragIndex, formData.treaties, onUpdateField]
    );

    const handleDragEnd = useCallback(() => {
        setDragIndex(null);
        // Cancel any ongoing scroll animation
        if (scrollAnimationRef.current) {
            cancelAnimationFrame(scrollAnimationRef.current);
            scrollAnimationRef.current = null;
        }
    }, []);

    const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();

        const container = scrollContainerRef.current;
        if (!container) return;

        const rect = container.getBoundingClientRect();
        const mouseY = e.clientY;

        // Calculate distance from top and bottom edges
        const distanceFromTop = mouseY - rect.top;
        const distanceFromBottom = rect.bottom - mouseY;

        // Cancel previous animation
        if (scrollAnimationRef.current) {
            cancelAnimationFrame(scrollAnimationRef.current);
            scrollAnimationRef.current = null;
        }

        // Auto-scroll when near edges
        if (distanceFromTop < SCROLL_ZONE_HEIGHT && container.scrollTop > 0) {
            // Scroll up - speed increases as you get closer to edge
            const speed = Math.max(1, SCROLL_SPEED * (1 - distanceFromTop / SCROLL_ZONE_HEIGHT));
            container.scrollTop -= speed;
        } else if (distanceFromBottom < SCROLL_ZONE_HEIGHT) {
            const maxScroll = container.scrollHeight - container.clientHeight;
            if (container.scrollTop < maxScroll) {
                // Scroll down - speed increases as you get closer to edge
                const speed = Math.max(1, SCROLL_SPEED * (1 - distanceFromBottom / SCROLL_ZONE_HEIGHT));
                container.scrollTop += speed;
            }
        }
    }, []);

    const handleUpdateTreaty = useCallback(
        (
            index: number,
            field: keyof TreatyMappingItem,
            value: TreatyMappingItem[keyof TreatyMappingItem]
        ) => {
            const treaty = formData.treaties[index];
            const updatedTreaties = formData.treaties.map((t, idx) => {
                if (idx !== index) return t;

                const updated = { ...t, [field]: value };

                // Auto-calculate surplustotalcapacity for SURPLUS treaties
                if (treaty.treatyTypeCode === TREATY_TYPE_CODES.SURPLUS) {
                    if (field === 'surpluslinesize' || field === 'nooflines') {
                        const lineSize =
                            field === 'surpluslinesize'
                                ? (value as number | null)
                                : t.surpluslinesize;
                        const lines =
                            field === 'nooflines'
                                ? (value as number | null)
                                : t.nooflines;
                        updated.surplustotalcapacity = calculateSurplusTotalCapacity(
                            lineSize,
                            lines
                        );
                    }
                }

                return updated;
            });

            onUpdateField('treaties', updatedTreaties);
        },
        [formData.treaties, onUpdateField]
    );

    return {
        dragIndex,
        isLoading,
        scrollContainerRef,
        handleDragStart,
        handleDragEnter,
        handleDragEnd,
        handleDragOver,
        handleUpdateTreaty,
        getFieldVisibility,
        calculateSurplusTotalCapacity,
    };
}
