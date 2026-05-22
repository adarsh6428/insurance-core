/**
 * iconMapping.ts - Centralized icon mapping for coverage sections
 *
 * Maps Lucide icon names from API/database to actual Lucide components.
 * Icons are stored as kebab-case names in the database (e.g., "flame", "trending-up", "lock")
 */
import {
    Shield,
    Flame,
    TrendingUp,
    Lock,
    Banknote,
    Settings,
    Laptop,
    Thermometer,
    Smartphone,
    Wine,
    Briefcase,
    Signpost,
    ShieldCheck,
    Scale,
    HardHat,
    Building,
    Truck,
    UserCog,
    Droplets,
    CloudRain,
    AlertTriangle,
    Zap,
    Layers,
    Package,
    Box,
    Home,
    Factory,
    Warehouse,
    Wind,
    Mountain,
    Umbrella,
    FileText,
    Globe,
    MapPin,
    DollarSign,
    User,
    Phone,
    CreditCard,
    Calendar,
    Clock,
    CheckCircle,
    XCircle,
    Info,
    type LucideIcon,
} from 'lucide-react'

/**
 * Complete icon mapping registry
 * Add new icons here as they are added to the database
 */
export const ICON_MAP: Record<string, LucideIcon> = {
    // Coverage icons
    flame: Flame,
    'trending-up': TrendingUp,
    lock: Lock,
    banknote: Banknote,
    settings: Settings,
    laptop: Laptop,
    thermometer: Thermometer,
    smartphone: Smartphone,
    wine: Wine,
    briefcase: Briefcase,
    signpost: Signpost,
    'shield-check': ShieldCheck,
    scale: Scale,
    'hard-hat': HardHat,
    building: Building,
    truck: Truck,
    'user-cog': UserCog,
    shield: Shield,
    droplets: Droplets,
    'cloud-rain': CloudRain,
    'alert-triangle': AlertTriangle,
    zap: Zap,
    layers: Layers,
    package: Package,
    box: Box,
    home: Home,
    factory: Factory,
    warehouse: Warehouse,
    wind: Wind,
    mountain: Mountain,
    umbrella: Umbrella,
    'file-text': FileText,
    globe: Globe,
    'map-pin': MapPin,
    'dollar-sign': DollarSign,

    // Form/UI icons
    user: User,
    phone: Phone,
    'credit-card': CreditCard,
    calendar: Calendar,
    clock: Clock,
    'check-circle': CheckCircle,
    'x-circle': XCircle,
    info: Info,
}

/**
 * Get Lucide icon component by name
 * @param iconName - Icon name from database (e.g., "flame", "trending-up")
 * @param fallback - Fallback icon if not found (defaults to Shield)
 * @returns Lucide icon component
 */
export const getIconByName = (
    iconName: string | undefined | null,
    fallback: LucideIcon = Shield
): LucideIcon => {
    if (!iconName) return fallback

    const normalizedName = iconName.toLowerCase().trim()
    return ICON_MAP[normalizedName] || fallback
}

/**
 * Alias for coverage-specific icon lookup
 */
export const getCoverageIcon = getIconByName

/**
 * Color variants for different coverage types
 */
export const COVERAGE_COLORS: Record<string, string> = {
    // Fire/Thermal
    flame: 'text-orange-600 dark:text-orange-400',
    thermometer: 'text-red-600 dark:text-red-400',

    // Water/Weather
    droplets: 'text-blue-600 dark:text-blue-400',
    'cloud-rain': 'text-blue-500 dark:text-blue-400',
    wind: 'text-cyan-600 dark:text-cyan-400',
    umbrella: 'text-indigo-600 dark:text-indigo-400',

    // Electrical/Energy
    zap: 'text-yellow-600 dark:text-yellow-400',
    'trending-up': 'text-emerald-600 dark:text-emerald-400',

    // Security
    lock: 'text-slate-600 dark:text-slate-400',
    shield: 'text-primary-600 dark:text-primary-400',
    'shield-check': 'text-emerald-600 dark:text-emerald-400',

    // Default
    default: 'text-primary-600 dark:text-primary-400',
}

/**
 * Get color class for coverage icon
 */
export const getCoverageColor = (
    iconName: string | undefined | null
): string => {
    if (!iconName) return COVERAGE_COLORS['default']
    const normalizedName = iconName.toLowerCase().trim()
    return COVERAGE_COLORS[normalizedName] || COVERAGE_COLORS['default']
}
