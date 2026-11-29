/**
 * Client for the careers PHP API (server/api) hosted on cPanel.
 *
 * On dynamicdelta.net the API sits next to the site, so a relative path is
 * used. Everywhere else (GitHub Pages copy, local `npm run dev`) the live
 * API is called directly; those origins are allowed in careers-config.php.
 */

const LIVE_API = 'https://dynamicdelta.net/new/api'

/**
 * Optional override, e.g. VITE_API_BASE=http://localhost:8000/api in .env.local for a fully
 * local test. Only honoured by `npm run dev` — production builds (deploy / cPanel zips) ignore
 * it, so a leftover .env.local can never point the live site at localhost.
 */
const OVERRIDE: string | undefined = import.meta.env.DEV ? import.meta.env.VITE_API_BASE : undefined

export const API_BASE =
  OVERRIDE ||
  (typeof window !== 'undefined' && window.location.hostname.endsWith('dynamicdelta.net')
    ? `${import.meta.env.BASE_URL}api`
    : LIVE_API)

export type Job = {
  id: number
  title: string
  division: string
  location: string
  type: string
  description: string | null
}

export type JobsResponse = {
  jobs: Job[]
  /** Currencies the Apply form offers; the first is the default (AED). */
  currencies: string[]
}

/** CV rules mirrored from server/api/_lib.php, so applicants hear about problems before uploading. */
export const CV_EXTENSIONS = ['pdf', 'doc', 'docx'] as const
export const CV_MAX_BYTES = 5 * 1024 * 1024

export async function fetchJobs(signal?: AbortSignal): Promise<JobsResponse> {
  const res = await fetch(`${API_BASE}/jobs.php`, { signal })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error ?? `Could not load positions (${res.status})`)
  }
  return { jobs: data.jobs, currencies: data.currencies?.length ? data.currencies : ['AED'] }
}

/** Notice-period choices in the Apply form; values are days (0 = immediately available). */
export const NOTICE_OPTIONS = [
  { label: 'Immediately available', days: 0 },
  { label: '1 month', days: 30 },
  { label: '2 months', days: 60 },
  { label: '3 months', days: 90 },
] as const
/** Longest notice an applicant can type under "Other" (mirrors NOTICE_MAX_DAYS in _lib.php). */
export const NOTICE_MAX_DAYS = 365

export type Application = {
  jobId: number
  expectedSalary: string
  currency: string
  /** Notice period in days; 0 = immediately available. */
  noticeDays: number
  cv: File
  /** Honeypot — always empty for real people. */
  website: string
}

/** Sends one application. Resolves on success, throws with a message the applicant can act on. */
export async function submitApplication(app: Application): Promise<void> {
  const form = new FormData()
  form.append('job_id', String(app.jobId))
  form.append('expected_salary', app.expectedSalary)
  form.append('currency', app.currency)
  form.append('notice_days', String(app.noticeDays))
  form.append('cv', app.cv)
  form.append('website', app.website)

  let res: Response
  try {
    res = await fetch(`${API_BASE}/apply.php`, { method: 'POST', body: form })
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.')
  }

  const data = await res.json().catch(() => null)
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error ?? 'Something went wrong. Please try again.')
  }
}

/** Client-side CV check; returns an error message, or null when the file is acceptable. */
export function checkCv(file: File): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (!(CV_EXTENSIONS as readonly string[]).includes(ext)) {
    return 'Please upload your CV as a PDF or Word document (.pdf, .doc, .docx).'
  }
  if (file.size > CV_MAX_BYTES) return 'That file is larger than 5 MB. Please upload a smaller CV.'
  if (file.size === 0) return 'That file is empty.'
  return null
}
