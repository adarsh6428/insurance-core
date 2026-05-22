/**
 * Motor Segment Picker
 * Gradient cards with SVG vehicle silhouettes. Dynamic via GetProductMasterList.
 */
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { useProductsList } from '@/hooks/queries/useProductsList'
import { safeJsonParse } from '@/utils/jsonUtils'

// ─── Gradient config by sublob ─────────────────────────────────────────────────

const getGradient = (sublob: string): string => {
    const s = sublob.toUpperCase()
    if (s.includes('FOUR') || s === 'PC') return 'from-blue-500 to-blue-700'
    if (s.includes('TWO') || s === 'TW') return 'from-orange-400 to-orange-600'
    if (s === 'GCV') return 'from-green-500 to-green-700'
    if (s === 'PCV') return 'from-purple-500 to-purple-700'
    return 'from-slate-400 to-slate-600'
}

// ─── SVG silhouettes (inline, white, semi-transparent) ─────────────────────────

const SedanSVG: React.FC<{ className?: string }> = ({ className }) => (
    <svg
        viewBox="0 0 80 40"
        fill="white"
        opacity={0.4}
        className={className}
        aria-hidden
    >
        <path d="M10 28h60v4H10zM12 28l8-14h28l8 14H12zm8-14h6l-2-6H22l-2 6zm12 0h8l-1-6h-6l-1 6zm12 0h6l-2-6h-2l-2 6z" />
        <circle cx="22" cy="32" r="5" />
        <circle cx="58" cy="32" r="5" />
    </svg>
)

const BikeSVG: React.FC<{ className?: string }> = ({ className }) => (
    <svg
        viewBox="0 0 80 40"
        fill="white"
        opacity={0.4}
        className={className}
        aria-hidden
    >
        <circle
            cx="18"
            cy="28"
            r="10"
            strokeWidth={3}
            stroke="white"
            fill="none"
        />
        <circle
            cx="62"
            cy="28"
            r="10"
            strokeWidth={3}
            stroke="white"
            fill="none"
        />
        <circle cx="18" cy="28" r="3" />
        <circle cx="62" cy="28" r="3" />
        <path d="M18 28l16-14h10l10 14H18zm16-14l4-6h6l-2 6h-8z" />
    </svg>
)

const TruckSVG: React.FC<{ className?: string }> = ({ className }) => (
    <svg
        viewBox="0 0 80 40"
        fill="white"
        opacity={0.4}
        className={className}
        aria-hidden
    >
        <rect x="2" y="12" width="50" height="20" rx="2" />
        <rect x="52" y="18" width="22" height="14" rx="2" />
        <rect
            x="54"
            y="20"
            width="10"
            height="8"
            rx="1"
            fill="rgba(0,0,0,0.2)"
        />
        <circle cx="16" cy="34" r="5" />
        <circle cx="52" cy="34" r="5" />
        <circle cx="68" cy="34" r="5" />
    </svg>
)

const BusSVG: React.FC<{ className?: string }> = ({ className }) => (
    <svg
        viewBox="0 0 80 40"
        fill="white"
        opacity={0.4}
        className={className}
        aria-hidden
    >
        <rect x="5" y="8" width="70" height="24" rx="3" />
        <rect
            x="8"
            y="11"
            width="10"
            height="8"
            rx="1"
            fill="rgba(0,0,0,0.2)"
        />
        <rect
            x="22"
            y="11"
            width="10"
            height="8"
            rx="1"
            fill="rgba(0,0,0,0.2)"
        />
        <rect
            x="48"
            y="11"
            width="10"
            height="8"
            rx="1"
            fill="rgba(0,0,0,0.2)"
        />
        <rect
            x="62"
            y="11"
            width="10"
            height="8"
            rx="1"
            fill="rgba(0,0,0,0.2)"
        />
        <circle cx="18" cy="35" r="4" />
        <circle cx="62" cy="35" r="4" />
    </svg>
)

const BoxSVG: React.FC<{ className?: string }> = ({ className }) => (
    <svg
        viewBox="0 0 80 40"
        fill="white"
        opacity={0.4}
        className={className}
        aria-hidden
    >
        <rect x="5" y="10" width="60" height="22" rx="3" />
        <rect x="65" y="20" width="10" height="12" rx="2" />
        <path d="M5 18h60" stroke="rgba(0,0,0,0.15)" strokeWidth={1} />
        <path d="M35 10v22" stroke="rgba(0,0,0,0.15)" strokeWidth={1} />
        <circle cx="18" cy="34" r="4" />
        <circle cx="55" cy="34" r="4" />
    </svg>
)

const getSegmentSVG = (
    sublob: string,
    className?: string
): React.ReactElement => {
    const s = sublob.toUpperCase()
    if (s.includes('FOUR') || s === 'PC')
        return <SedanSVG className={className} />
    if (s.includes('TWO') || s === 'TW')
        return <BikeSVG className={className} />
    if (s === 'GCV') return <TruckSVG className={className} />
    if (s === 'PCV') return <BusSVG className={className} />
    return <BoxSVG className={className} />
}

interface IMotorSegmentPickerProps {
    selectedProductId: number | null
    onChange: (productId: number, lob: string, sublob: string) => void
}

const MotorSegmentPicker: React.FC<IMotorSegmentPickerProps> = ({
    selectedProductId,
    onChange,
}) => {
    const { t } = useTranslation()
    const {
        data: products,
        isLoading,
        isError,
    } = useProductsList({ lob: 'MOTO' })

    const sortedProducts = React.useMemo(() => {
        const getSeq = (metadata?: string | null): number =>
            Number(
                safeJsonParse<{ displaysequence?: number }>(metadata, {})
                    ?.displaysequence ?? Infinity
            )
        return [...(products ?? [])]
            .map((p) => ({ p, seq: getSeq(p.metadata) }))
            .sort((a, b) => a.seq - b.seq)
            .map((x) => x.p)
    }, [products])

    return (
        <div>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                {t('motor.vehicle.selectSegment', 'Select Vehicle Type')}
            </p>

            {isError && (
                <p className="text-sm text-amber-600 dark:text-amber-400 mb-3">
                    {t(
                        'motor.vehicle.segmentLoadError',
                        'Could not load vehicle types. Please try again.'
                    )}
                </p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {isLoading
                    ? Array.from({ length: 4 }).map((_, i) => (
                          <div
                              key={i}
                              className="animate-pulse h-36 rounded-xl bg-gray-200 dark:bg-slate-700"
                          />
                      ))
                    : sortedProducts.map((product) => {
                          const isSelected =
                              product.productid === selectedProductId
                          const gradient = getGradient(product.sublob)

                          return (
                              <button
                                  key={product.productid}
                                  type="button"
                                  onClick={() =>
                                      onChange(
                                          product.productid,
                                          product.lob,
                                          product.sublob
                                      )
                                  }
                                  className={`
                                    relative h-36 rounded-xl overflow-hidden transition-all cursor-pointer
                                    bg-gradient-to-br ${gradient}
                                    ${
                                        isSelected
                                            ? 'ring-4 ring-white dark:ring-white shadow-2xl scale-105'
                                            : 'opacity-85 hover:opacity-100 hover:scale-[1.02]'
                                    }
                                  `}
                              >
                                  {/* Vehicle silhouette — bottom right */}
                                  <div className="absolute bottom-0 right-0 w-20 h-12 pointer-events-none">
                                      {getSegmentSVG(
                                          product.sublob,
                                          'w-full h-full'
                                      )}
                                  </div>

                                  {/* Label — top left */}
                                  <span className="absolute top-3 left-3 text-xs font-bold text-white leading-tight text-left">
                                      {product.sublobname ??
                                          product.productname}
                                  </span>

                                  {/* Selected checkmark */}
                                  {isSelected && (
                                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-white/30 flex items-center justify-center">
                                          <svg
                                              className="w-3 h-3 text-white"
                                              viewBox="0 0 12 12"
                                              fill="none"
                                          >
                                              <path
                                                  d="M2 6l3 3 5-5"
                                                  stroke="currentColor"
                                                  strokeWidth={2}
                                                  strokeLinecap="round"
                                                  strokeLinejoin="round"
                                              />
                                          </svg>
                                      </div>
                                  )}
                              </button>
                          )
                      })}
            </div>
        </div>
    )
}

export { MotorSegmentPicker }
