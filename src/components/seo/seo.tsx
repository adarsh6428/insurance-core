import { Helmet } from 'react-helmet-async'

const APP_NAME = 'Insurance Core'

interface SeoProps {
    /** Page-specific title. Rendered as "title | Insurance Core" */
    title?: string
    /** Meta description for the page */
    description?: string
}

export default function Seo({ title, description }: SeoProps) {
    const fullTitle = title ? `${title} | ${APP_NAME}` : APP_NAME

    return (
        <Helmet>
            <title>{fullTitle}</title>
            {description && <meta name="description" content={description} />}
        </Helmet>
    )
}
