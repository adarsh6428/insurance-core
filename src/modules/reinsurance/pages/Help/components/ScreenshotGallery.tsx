/**
 * ScreenshotGallery Component - Display miniature screenshots of application screens
 */
import { Edit, Eye, ImageIcon, Plus } from 'lucide-react'
import type React from 'react'
import { useMemo, useState } from 'react'
import { useBase64Images } from '../hooks/useBase64Images'

export interface IScreenshot {
    id: string
    label: string
    type: 'list' | 'add' | 'edit' | 'view'
    imagePath?: string
    description?: string
}

interface IScreenshotGalleryProps {
    screenshots: IScreenshot[]
    title?: string
    className?: string
}

const typeIcons = {
    list: ImageIcon,
    add: Plus,
    edit: Edit,
    view: Eye,
}

const typeColors = {
    list: 'from-blue-500 to-blue-600',
    add: 'from-green-500 to-green-600',
    edit: 'from-yellow-500 to-yellow-600',
    view: 'from-purple-500 to-purple-600',
}

const typeLabels = {
    list: 'List View',
    add: 'Add Form',
    edit: 'Edit Form',
    view: 'Detail View',
}

export const ScreenshotGallery: React.FC<IScreenshotGalleryProps> = ({
    screenshots,
    title = 'Screen Previews',
    className = '',
}) => {
    const [selectedImage, setSelectedImage] = useState<string | null>(null)

    // Extract all image paths for base64 conversion
    const imagePaths = useMemo(
        () => screenshots.filter((s) => s.imagePath).map((s) => s.imagePath!),
        [screenshots]
    )

    // Convert images to base64 for PDF generation
    const { base64Images } = useBase64Images(imagePaths)

    return (
        <div className={`space-y-4 ${className}`}>
            <h5 className="font-semibold text-gray-900 dark:text-gray-100">
                {title}
            </h5>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {screenshots.map((screenshot) => {
                    const Icon = typeIcons[screenshot.type]
                    const gradient = typeColors[screenshot.type]
                    const defaultLabel = typeLabels[screenshot.type]

                    return (
                        <button
                            type="button"
                            key={screenshot.id}
                            onClick={() =>
                                screenshot.imagePath &&
                                setSelectedImage(screenshot.imagePath)
                            }
                            className="group relative overflow-hidden rounded-lg border-2 border-gray-200 dark:border-gray-700 hover:border-primary-500 dark:hover:border-primary-400 transition-all hover:shadow-lg bg-white dark:bg-gray-800"
                        >
                            {/* Thumbnail Container */}
                            <div className="aspect-video relative bg-linear-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
                                {screenshot.imagePath ? (
                                    <img
                                        src={
                                            base64Images[
                                                screenshot.imagePath
                                            ] || screenshot.imagePath
                                        }
                                        alt={screenshot.label}
                                        className="w-full h-full object-cover object-top"
                                    />
                                ) : (
                                    /* Placeholder with gradient and icon */
                                    <div
                                        className={`w-full h-full flex flex-col items-center justify-center bg-linear-to-br ${gradient} text-white`}
                                    >
                                        <Icon className="w-12 h-12 mb-2 opacity-80" />
                                        <span className="text-xs font-medium opacity-90">
                                            Preview Coming Soon
                                        </span>
                                    </div>
                                )}

                                {/* Overlay on hover */}
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                                    <Eye className="w-6 h-6 text-white drop-shadow-lg" />
                                </div>
                            </div>

                            {/* Label */}
                            <div className="p-3 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
                                <div className="flex items-center gap-2">
                                    <Icon className="w-4 h-4 text-gray-500 dark:text-gray-400 shrink-0" />
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                                            {screenshot.label || defaultLabel}
                                        </p>
                                        {screenshot.description && (
                                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
                                                {screenshot.description}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Badge */}
                            <div className="absolute top-2 right-2">
                                <span
                                    className={`px-2 py-1 text-xs font-semibold rounded-full bg-linear-to-r ${gradient} text-white shadow-md`}
                                >
                                    {screenshot.type.toUpperCase()}
                                </span>
                            </div>
                        </button>
                    )
                })}
            </div>

            {/* Modal for full-size image */}
            {selectedImage && (
                <div
                    className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
                    onClick={() => setSelectedImage(null)}
                >
                    <div className="relative max-w-6xl w-full max-h-[90vh] overflow-auto bg-white dark:bg-gray-900 rounded-lg shadow-2xl">
                        <button
                            type="button"
                            onClick={() => setSelectedImage(null)}
                            className="absolute top-4 right-4 p-2 bg-white dark:bg-gray-800 rounded-full shadow-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors z-10"
                        >
                            <span className="sr-only">Close</span>
                            <svg
                                className="w-6 h-6 text-gray-700 dark:text-gray-300"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                                />
                            </svg>
                        </button>
                        <img
                            src={base64Images[selectedImage] || selectedImage}
                            alt="Full size preview"
                            className="w-full h-auto"
                        />
                    </div>
                </div>
            )}
        </div>
    )
}
