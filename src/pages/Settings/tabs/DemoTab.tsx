import React from 'react'
import { FlaskConical } from 'lucide-react'
import { useGHIDemoStore } from '@modules/product/pages/GHI/store/ghiDemoStore'
import { useGTLDemoStore } from '@modules/product/pages/GTL/store/gtlDemoStore'

export const DemoTab: React.FC = () => {
    const { isDemoMode: isGHIDemoMode, toggleDemoMode: toggleGHIDemoMode } =
        useGHIDemoStore()
    const { isDemoMode: isGTLDemoMode, toggleDemoMode: toggleGTLDemoMode } =
        useGTLDemoStore()

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-2 text-primary-800 dark:text-primary-200 mb-4">
                <FlaskConical className="w-5 h-5" />
                <h3 className="font-semibold">Demo Mode</h3>
            </div>

            <section className="space-y-4">
                {/* GHI Demo Mode Toggle */}
                <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium text-slate-700 dark:text-slate-200">
                                GHI Demo Mode
                            </p>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                Use hardcoded API responses for
                                GetProductInitialData and ValidateAndCalculate
                                in GHI
                            </p>
                        </div>
                        <button
                            type="button"
                            role="switch"
                            aria-checked={isGHIDemoMode}
                            onClick={toggleGHIDemoMode}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                isGHIDemoMode
                                    ? 'bg-primary-600'
                                    : 'bg-slate-300 dark:bg-slate-600'
                            }`}
                        >
                            <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                    isGHIDemoMode
                                        ? 'translate-x-6'
                                        : 'translate-x-1'
                                }`}
                            />
                        </button>
                    </div>
                </div>

                {/* GTL Demo Mode Toggle */}
                <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium text-slate-700 dark:text-slate-200">
                                GTL Demo Mode
                            </p>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                Use hardcoded API responses for GTL quote
                                calculations and member data
                            </p>
                        </div>
                        <button
                            type="button"
                            role="switch"
                            aria-checked={isGTLDemoMode}
                            onClick={toggleGTLDemoMode}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                isGTLDemoMode
                                    ? 'bg-primary-600'
                                    : 'bg-slate-300 dark:bg-slate-600'
                            }`}
                        >
                            <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                    isGTLDemoMode
                                        ? 'translate-x-6'
                                        : 'translate-x-1'
                                }`}
                            />
                        </button>
                    </div>
                </div>
            </section>

            {/* Status Indicator */}
            <section className="pt-6 border-t border-slate-100 dark:border-slate-700">
                <h4 className="font-medium text-slate-700 dark:text-slate-200 mb-4">
                    Current Status
                </h4>
                <div className="grid grid-cols-2 gap-3">
                    <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            GHI Demo Mode
                        </p>
                        <p className="text-lg font-semibold mt-1">
                            <span
                                className={
                                    isGHIDemoMode
                                        ? 'text-green-600 dark:text-green-400'
                                        : 'text-slate-400 dark:text-slate-500'
                                }
                            >
                                {isGHIDemoMode ? 'Active' : 'Off'}
                            </span>
                        </p>
                    </div>
                    <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            GTL Demo Mode
                        </p>
                        <p className="text-lg font-semibold mt-1">
                            <span
                                className={
                                    isGTLDemoMode
                                        ? 'text-green-600 dark:text-green-400'
                                        : 'text-slate-400 dark:text-slate-500'
                                }
                            >
                                {isGTLDemoMode ? 'Active' : 'Off'}
                            </span>
                        </p>
                    </div>
                </div>
            </section>
        </div>
    )
}
