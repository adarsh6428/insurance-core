/**
 * Help Masters Images
 *
 * Import images directly so Vite bundles them into the npm package.
 * These will be available when consuming the library.
 */

// Brokers
import brokersAdd from './brokers-add.png'
import brokersEdit from './brokers-edit.png'
import brokersList from './brokers-list.png'

// Countries & Currencies
import countriesList from './countries-list.png'
import currenciesList from './currencies-list.png'

// FRN
import frnList from './frn-list.png'

// Products
import productsList from './products-list.png'

// Rating Agencies
import ratingAgenciesAdd from './rating-agencies-add.png'
import ratingAgenciesEdit from './rating-agencies-edit.png'
import ratingAgenciesList from './rating-agencies-list.png'

// Reinsurer Ratings
import reinsurerRatingsAdd from './reinsurer-ratings-add.png'
import reinsurerRatingsList from './reinsurer-ratings-list.png'
import reinsurerRatingsView from './reinsurer-ratings-view.png'

// Reinsurers
import reinsurersAdd from './reinsurers-add.png'
import reinsurersList from './reinsurers-list.png'
import reinsurersView from './reinsurers-view.png'

// RI Coverage Group
import riCoverageGroupAdd from './ri-coverage-group-add.png'
import riCoverageGroupEdit from './ri-coverage-group-edit.png'
import riCoverageGroupList from './ri-coverage-group-list.png'
import riCoverageGroupMapping from './ri-coverage-group-mapping.png'

// Export individual images
export {
    brokersAdd,
    brokersEdit,
    brokersList,
    countriesList,
    currenciesList,
    frnList,
    productsList,
    ratingAgenciesAdd,
    ratingAgenciesEdit,
    ratingAgenciesList,
    reinsurerRatingsAdd,
    reinsurerRatingsList,
    reinsurerRatingsView,
    reinsurersAdd,
    reinsurersList,
    reinsurersView,
    riCoverageGroupAdd,
    riCoverageGroupEdit,
    riCoverageGroupList,
    riCoverageGroupMapping,
}

// Export as a map for easy lookup by key
export const helpMastersImages: Record<string, string> = {
    'brokers-add': brokersAdd,
    'brokers-edit': brokersEdit,
    'brokers-list': brokersList,
    'countries-list': countriesList,
    'currencies-list': currenciesList,
    'frn-list': frnList,
    'products-list': productsList,
    'rating-agencies-add': ratingAgenciesAdd,
    'rating-agencies-edit': ratingAgenciesEdit,
    'rating-agencies-list': ratingAgenciesList,
    'reinsurer-ratings-add': reinsurerRatingsAdd,
    'reinsurer-ratings-list': reinsurerRatingsList,
    'reinsurer-ratings-view': reinsurerRatingsView,
    'reinsurers-add': reinsurersAdd,
    'reinsurers-list': reinsurersList,
    'reinsurers-view': reinsurersView,
    'ri-coverage-group-add': riCoverageGroupAdd,
    'ri-coverage-group-edit': riCoverageGroupEdit,
    'ri-coverage-group-list': riCoverageGroupList,
    'ri-coverage-group-mapping': riCoverageGroupMapping,
}

/**
 * Get image URL by filename (without extension)
 * @param name - Image name like 'countries-list', 'brokers-add'
 * @returns The bundled image URL or undefined if not found
 */
export function getHelpMasterImage(name: string): string | undefined {
    return helpMastersImages[name]
}
