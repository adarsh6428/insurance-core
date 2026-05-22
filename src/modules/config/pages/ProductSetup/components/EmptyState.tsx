import { Package, Plus } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Card, Button } from '@/components/ui'

interface EmptyStateProps {
    onCreateNew: () => void
}

export function EmptyState({ onCreateNew }: EmptyStateProps) {
    const { t } = useTranslation()

    return (
        <Card className="p-16 text-center bg-white dark:bg-slate-800 border-dashed border-2">
            <div className="w-24 h-24 rounded-full bg-slate-50 dark:bg-slate-700/50 flex items-center justify-center mx-auto mb-6 shadow-xs border border-slate-100 dark:border-slate-600">
                <Package className="w-12 h-12 text-slate-300" />
            </div>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-3">
                {t('config.products.noProducts', 'No products configured yet')}
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mb-10 max-w-sm mx-auto leading-relaxed">
                {t(
                    'config.products.noProductsDesc',
                    'Start by defining your first insurance product. You can configure base parameters, rules, and versions.'
                )}
            </p>
            <Button
                variant="primary"
                size="lg"
                icon={<Plus className="w-5 h-5" />}
                onClick={onCreateNew}
                className="rounded-xl px-10 shadow-xl shadow-primary-500/20"
            >
                {t('config.products.newProduct', 'Create My First Product')}
            </Button>
        </Card>
    )
}
