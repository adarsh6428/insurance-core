/**
 * PaymentMethodSelector - Reusable payment method selection grid
 */
import React from "react";
import { useTranslation } from "@/context/LanguageContext";
import { CheckCircle, Clock } from "lucide-react";
import { formatCurrency } from "@/constants/currency";
import { PAYMENT_METHODS, CASH_LIMIT } from "./constants";
import type { PaymentMethodType } from "./types";

interface PaymentMethodSelectorProps {
  selectedMethod: PaymentMethodType | null;
  onMethodSelect: (methodId: PaymentMethodType) => void;
  premiumAmount: number;
  /** Filter which methods to show */
  availableMethods?: PaymentMethodType[];
  /** Compact mode for modals */
  compact?: boolean;
}

export const PaymentMethodSelector: React.FC<PaymentMethodSelectorProps> = ({
  selectedMethod,
  onMethodSelect,
  premiumAmount,
  availableMethods,
  compact = false,
}) => {
  const { t } = useTranslation();
  const isCashAllowed = premiumAmount <= CASH_LIMIT;

  // Filter methods if availableMethods is provided
  const methods = availableMethods
    ? PAYMENT_METHODS.filter(m => availableMethods.includes(m.id))
    : PAYMENT_METHODS;

  return (
    <div>
      <h3 className={`font-semibold text-gray-900 dark:text-gray-100 ${compact ? 'text-base mb-3' : 'text-lg mb-4'}`}>
        {t("payment.selectPaymentMethod")}
      </h3>
      <div className={`grid gap-3 ${
        compact
          ? 'grid-cols-2 sm:grid-cols-3'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
      }`}>
        {methods.map((method) => {
          const Icon = method.icon;
          const isSelected = selectedMethod === method.id;
          const isDisabled = method.id === "cash" && !isCashAllowed;

          return (
            <button
              key={method.id}
              onClick={() => onMethodSelect(method.id)}
              disabled={isDisabled}
              className={`
                relative ${compact ? 'p-3' : 'p-5'} rounded-xl border-2 text-left transition-all duration-200
                ${isSelected
                  ? "border-primary-500 bg-primary-50 dark:bg-slate-700 ring-2 ring-primary-500-20"
                  : "border-gray-200 dark:border-gray-700 bg-white dark:bg-slate-800 hover:border-primary-300 dark:hover:border-primary-700 hover:shadow-md"
                }
                ${isDisabled
                  ? "opacity-50 cursor-not-allowed"
                  : "cursor-pointer"
                }
              `}
            >
              {isSelected && (
                <div className="absolute top-2 right-2">
                  <CheckCircle className={`${compact ? 'w-4 h-4' : 'w-5 h-5'} text-primary-600 dark:text-primary-400`} />
                </div>
              )}
              <div className={`
                inline-flex ${compact ? 'p-2' : 'p-2.5'} rounded-lg mb-2
                ${isSelected
                  ? "bg-primary-100 dark:bg-slate-700"
                  : "bg-gray-100 dark:bg-slate-700"
                }
              `}>
                <Icon className={`${compact ? 'w-4 h-4' : 'w-5 h-5'} ${
                  isSelected
                    ? "text-primary-600 dark:text-primary-400"
                    : "text-gray-600 dark:text-gray-400"
                }`} />
              </div>
              <h4 className={`font-semibold mb-0.5 ${compact ? 'text-sm' : ''} ${
                isSelected
                  ? "text-primary-900 dark:text-primary-100"
                  : "text-gray-900 dark:text-gray-100"
              }`}>
                {t(method.labelKey)}
              </h4>
              {!compact && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                  {t(method.descKey)}
                </p>
              )}
              <div className={`flex items-center gap-1.5 ${compact ? 'text-[10px]' : 'text-xs'} text-gray-500 dark:text-gray-400`}>
                <Clock className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                <span>{method.processingTime}</span>
              </div>
              {isDisabled && (
                <p className={`mt-1 ${compact ? 'text-[10px]' : 'text-xs'} text-red-500 dark:text-red-400`}>
                  {t("payment.cashLimitExceeded", { limit: formatCurrency(CASH_LIMIT) })}
                </p>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
