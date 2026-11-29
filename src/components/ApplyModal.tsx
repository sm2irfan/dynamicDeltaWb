import { useEffect, useId, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { NOTICE_MAX_DAYS, NOTICE_OPTIONS, checkCv, submitApplication, type Job } from '../lib/careersApi'
import { getLenis } from '../lib/lenis'

type Status = 'idle' | 'submitting' | 'success' | 'error'

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`

/**
 * Apply popup: drop a CV, state an expected monthly salary (currency
 * defaults to AED), submit. Rendered in a portal over the whole page.
 */
function ApplyModal({ job, currencies, onClose }: { job: Job; currencies: string[]; onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [salary, setSalary] = useState('')
  const [currency, setCurrency] = useState(currencies[0] ?? 'AED')
  /** Selected notice option: a preset's days as a string, 'other', or '' (not chosen yet). */
  const [notice, setNotice] = useState('')
  const [otherDays, setOtherDays] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)

  const dialogRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const titleId = useId()
  const salaryId = useId()
  const currencyId = useId()
  const noticeId = useId()
  const otherDaysId = useId()

  const busy = status === 'submitting'

  // Lock page scroll, focus the dialog, and restore both on close
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    const lenis = getLenis()
    lenis?.stop()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogRef.current?.focus()

    return () => {
      document.body.style.overflow = prevOverflow
      lenis?.start()
      previouslyFocused?.focus()
    }
  }, [])

  // Escape closes (but not mid-upload)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  const pickFile = (picked: File | undefined) => {
    if (!picked) return
    const problem = checkCv(picked)
    setFileError(problem)
    setFile(problem ? null : picked)
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    pickFile(e.dataTransfer.files[0])
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!file) {
      setFileError('Please add your CV.')
      return
    }
    if (!salary || Number(salary) < 1) {
      setError('Please enter your expected monthly salary.')
      return
    }
    if (notice === '') {
      setError('Please choose your notice period.')
      return
    }
    const noticeDays = notice === 'other' ? Number(otherDays) : Number(notice)
    if (notice === 'other' && !(noticeDays >= 1 && noticeDays <= NOTICE_MAX_DAYS)) {
      setError(`Please enter your notice period in days (1–${NOTICE_MAX_DAYS}).`)
      return
    }
    setStatus('submitting')
    try {
      await submitApplication({
        jobId: job.id,
        expectedSalary: salary,
        currency,
        noticeDays,
        cv: file,
        website: honeypot,
      })
      setStatus('success')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setStatus('error')
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(e) => {
        // Click on the dimmed backdrop (not inside the dialog) closes
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-lenis-prevent
        className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-surface p-6 shadow-2xl outline-none sm:rounded-3xl sm:p-10"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="Close"
          className="absolute top-5 right-5 flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink-dim transition-colors hover:border-brand hover:text-brand-deep disabled:opacity-40"
        >
          &#10005;
        </button>

        {status === 'success' ? (
          <div className="py-6 text-center">
            <div className="brand-gradient mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl text-paper">
              &#10003;
            </div>
            <h2 id={titleId} className="display mt-6 text-3xl">
              Application received
            </h2>
            <p className="mx-auto mt-4 max-w-sm leading-relaxed text-ink-dim">
              Thank you for applying for <strong className="text-ink">{job.title}</strong>. Our team will review your
              CV and contact you if your profile matches.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="brand-gradient mt-8 rounded-full px-8 py-3.5 text-sm font-bold text-paper"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate>
            <p className="eyebrow">Apply</p>
            <h2 id={titleId} className="display mt-4 pr-10 text-2xl md:text-3xl">
              {job.title}
            </h2>
            <p className="mt-2 text-sm text-ink-dim">
              {job.division} · {job.location} · {job.type}
            </p>
            {job.description && (
              <p className="mt-4 text-sm leading-relaxed whitespace-pre-line text-ink-dim">{job.description}</p>
            )}

            {/* CV drop zone — also a normal file picker for click / keyboard */}
            <label
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={`mt-8 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors duration-300 focus-within:border-brand ${
                dragging
                  ? 'border-brand bg-brand/10'
                  : file
                    ? 'border-brand/50 bg-paper-soft'
                    : 'border-line bg-surface-soft hover:border-brand/60'
              }`}
            >
              <input
                ref={inputRef}
                type="file"
                name="cv"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="sr-only"
                disabled={busy}
                onChange={(e) => pickFile(e.target.files?.[0])}
              />
              {file ? (
                <>
                  <span className="text-3xl text-brand-deep">&#128196;</span>
                  <span className="mt-3 font-semibold break-all text-ink">{file.name}</span>
                  <span className="mt-1 text-xs text-ink-dim">
                    {formatSize(file.size)} · click or drop to replace
                  </span>
                </>
              ) : (
                <>
                  <span className="text-3xl text-brand-deep">&#8679;</span>
                  <span className="mt-3 font-semibold text-ink">Drop your CV here, or click to choose</span>
                  <span className="mt-1 text-xs text-ink-dim">PDF or Word · up to 5 MB</span>
                </>
              )}
            </label>
            {fileError && (
              <p role="alert" className="mt-2 text-sm font-medium text-brand-deep">
                {fileError}
              </p>
            )}

            {/* Expected salary */}
            <div className="mt-6 grid grid-cols-[1fr_auto] gap-3">
              <div>
                <label htmlFor={salaryId} className="text-xs font-bold tracking-wide text-ink-dim uppercase">
                  Expected monthly salary <span className="text-brand-deep">*</span>
                </label>
                <input
                  id={salaryId}
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="e.g. 12,000"
                  value={salary ? Number(salary).toLocaleString('en-US') : ''}
                  onChange={(e) => setSalary(e.target.value.replace(/\D/g, '').slice(0, 9))}
                  disabled={busy}
                  required
                  className="mt-2 w-full rounded-2xl border border-line bg-surface px-5 py-3.5 text-base text-ink shadow-sm outline-none transition-all duration-300 focus:border-brand focus:shadow-[0_0_0_4px_rgba(166,43,31,0.15)]"
                />
              </div>
              <div>
                <label htmlFor={currencyId} className="text-xs font-bold tracking-wide text-ink-dim uppercase">
                  Currency
                </label>
                <select
                  id={currencyId}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  disabled={busy}
                  className="mt-2 w-full rounded-2xl border border-line bg-surface px-4 py-3.5 text-base text-ink shadow-sm outline-none transition-all duration-300 focus:border-brand focus:shadow-[0_0_0_4px_rgba(166,43,31,0.15)]"
                >
                  {currencies.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Notice period: presets, or "Other" with a number of days */}
            <div className={`mt-6 grid gap-3 ${notice === 'other' ? 'grid-cols-[1fr_8rem]' : 'grid-cols-1'}`}>
              <div>
                <label htmlFor={noticeId} className="text-xs font-bold tracking-wide text-ink-dim uppercase">
                  Notice period <span className="text-brand-deep">*</span>
                </label>
                <select
                  id={noticeId}
                  value={notice}
                  onChange={(e) => setNotice(e.target.value)}
                  disabled={busy}
                  required
                  className={`mt-2 w-full rounded-2xl border border-line bg-surface px-4 py-3.5 text-base shadow-sm outline-none transition-all duration-300 focus:border-brand focus:shadow-[0_0_0_4px_rgba(166,43,31,0.15)] ${
                    notice === '' ? 'text-ink-dim' : 'text-ink'
                  }`}
                >
                  <option value="" disabled>
                    Select…
                  </option>
                  {NOTICE_OPTIONS.map((o) => (
                    <option key={o.days} value={String(o.days)}>
                      {o.label}
                    </option>
                  ))}
                  <option value="other">Other (number of days)</option>
                </select>
              </div>

              {notice === 'other' && (
                <div>
                  <label htmlFor={otherDaysId} className="text-xs font-bold tracking-wide text-ink-dim uppercase">
                    Days
                  </label>
                  <div className="relative mt-2">
                    <input
                      id={otherDaysId}
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="e.g. 10"
                      value={otherDays}
                      onChange={(e) => setOtherDays(e.target.value.replace(/\D/g, '').slice(0, 3))}
                      disabled={busy}
                      required
                      autoFocus
                      className="w-full rounded-2xl border border-line bg-surface py-3.5 pr-14 pl-4 text-base text-ink shadow-sm outline-none transition-all duration-300 focus:border-brand focus:shadow-[0_0_0_4px_rgba(166,43,31,0.15)]"
                    />
                    <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-sm text-ink-dim">
                      days
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Honeypot: invisible to people, tempting to bots */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label>
                Website
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </label>
            </div>

            {error && (
              <p role="alert" className="mt-5 rounded-2xl bg-brand/10 px-5 py-3 text-sm font-medium text-brand-deep">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="brand-gradient mt-8 inline-flex w-full items-center justify-center gap-3 rounded-full px-8 py-4 text-sm font-bold text-paper shadow-[0_16px_35px_-12px_rgba(166,43,31,0.55)] transition-opacity disabled:opacity-60"
            >
              {busy ? 'Sending…' : 'Submit application'}
              {!busy && <span>&#8594;</span>}
            </button>
            <p className="mt-4 text-center text-xs text-ink-dim">
              Your CV is used only to assess your application.
            </p>
          </form>
        )}
      </div>
    </div>,
    document.body,
  )
}

export default ApplyModal
