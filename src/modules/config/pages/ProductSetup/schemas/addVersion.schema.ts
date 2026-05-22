import { z } from 'zod'

// ── Environment row schema ─────────────────────────────────────────────────────
// Maps directly to the envstatus array expected by SaveProductVersion API:
// { env, status, startdate, todate }

export const envEndpointSchema = z.object({
    /** Environment name (e.g. DEVELOPMENT, PRODUCTION) — required when a row is present */
    environment: z.string().min(1, 'Environment name is required'),
    /** Start date as YYYY-MM-DD string */
    startfrom: z.string(),
    /** End date as YYYY-MM-DD string */
    endby: z.string(),
    /** Environment status — 'LIVE' or 'DISABLED' (matches API values) */
    status: z.enum(['LIVE', 'DISABLED']),
})

// ── Add / Edit version form schema ────────────────────────────────────────────

export const addVersionSchema = z.object({
    /** Version number — user editable, sent as number to API */
    versionid: z.string().min(1, 'Version ID is required'),
    /** Major or Minor — dropdown selection */
    versionchangetype: z.string().min(1, 'Version change type is required'),
    /** UIN string — empty means pass null to API */
    uin: z.string(),
    /** Effective from date (YYYY-MM-DD) */
    fromdate: z.string().min(1, 'From date is required'),
    /** Effective to date (YYYY-MM-DD) — optional */
    todate: z.string(),
    /**
     * Version status sent to API (e.g. ACTV, INACTV).
     * Optional — user may leave this blank when creating a new version.
     */
    versionstatus: z.string(),
    /**
     * Environment endpoints list — fully optional.
     * User does not need to configure environments to save a version.
     * When rows are added, each row's environment name is required.
     */
    environments: z.array(envEndpointSchema),
})

export type AddVersionFormData = z.infer<typeof addVersionSchema>
export type EnvEndpointFormData = z.infer<typeof envEndpointSchema>
