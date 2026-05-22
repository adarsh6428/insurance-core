import { useAuthStore } from '@/store/authStore'
import { LobProposalFlow } from './Components/LobProposalFlow'
import { ProductProposalFlow } from './Components/ProductProposalFlow'

export function ProposalMappingPage() {
    const { selectedConfig } = useAuthStore()

    // Product mode when productid is set in selectedConfig (set by handleNavigation before routing here)
    const isProductMode = !!selectedConfig?.productid

    const lobCode = selectedConfig?.lob || null
    const subLobCode = selectedConfig?.sublob || null

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-2 selection:bg-primary-500/30">
            <div className="px-1 sm:px-1 lg:px-0 py-0">
                {isProductMode ? (
                    <ProductProposalFlow
                        lobCode={lobCode}
                        subLobCode={subLobCode}
                    />
                ) : (
                    <LobProposalFlow
                        lobCode={lobCode}
                        subLobCode={subLobCode}
                    />
                )}
            </div>
        </div>
    )
}

export default ProposalMappingPage
