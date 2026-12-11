import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Logo } from './Logo'
import NavCircuit from './NavCircuit'
import { company, nav } from '../data/site'
import { pad, telHref, mailHref } from '../lib/utils'

/** How long the sliding doors take to meet — content waits for this. */
const DOOR_TRAVEL = 900
const DOORS_CLOSED = DOOR_TRAVEL - 150 // start the cascade just as they land

function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const barRef = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()

  // Solidify the bar once the hero has scrolled past
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  // Lock the page behind the overlay while it's open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
          scrolled && !menuOpen
            ? 'border-b border-line bg-paper/90 shadow-sm backdrop-blur-md'
            : 'border-b border-transparent'
        }`}
      >
        <div ref={barRef} className="relative mx-auto flex max-w-[88rem] items-center justify-between px-6 py-5 md:px-10">
          {/* Home only, at the top of the page: wires with resistors linking logo → menu → screen edge */}
          <NavCircuit containerRef={barRef} visible={pathname === '/' && !scrolled && !menuOpen} />
          {/* White tagline only while the bar is clear over an inner page's dark hero;
              the light scrolled bar, the light Home hero and the open menu all get red. */}
          <Logo onDark={pathname !== '/' && !scrolled && !menuOpen} />

          {/* Tighter spacing on smaller laptops (1024–1279px) so "Get a Quote" keeps one line */}
          <nav className="hidden items-center gap-1 rounded-full border border-line bg-surface/80 p-1.5 shadow-sm backdrop-blur-sm lg:flex xl:gap-2">
            {nav.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `rounded-full px-3 py-2 text-sm font-semibold whitespace-nowrap transition-all duration-300 xl:px-4 ${
                    isActive ? 'brand-gradient text-paper shadow' : 'text-ink-dim hover:text-ink'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <a
              href={telHref(company.phones[0])}
              className={`hidden text-sm font-semibold transition-colors xl:block ${
                scrolled || pathname === '/'
                  ? 'text-ink-dim hover:text-brand-deep'
                  : 'text-paper drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)] hover:text-brand-lit'
              }`}
            >
              {company.phones[0]}
            </a>

            <Link
              to="/contact"
              data-magnetic
              className="brand-gradient hidden shrink-0 rounded-full px-5 py-2.5 text-sm font-bold whitespace-nowrap text-paper shadow-[0_10px_25px_-10px_rgba(166,43,31,0.6)] transition-transform duration-300 hover:-translate-y-0.5 md:block"
            >
              Get a Quote
            </Link>

            {/* Two bars that cross into an X while the overlay is open */}
            <button
              type="button"
              data-magnetic
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              className="group relative z-50 flex h-11 w-11 flex-col items-center justify-center gap-2 rounded-full border border-line bg-surface shadow-sm transition-transform duration-300 ease-out"
            >
              <span
                className={`h-0.5 w-5 rounded-full bg-ink transition-all duration-400 ${
                  menuOpen ? 'translate-y-[3.5px] rotate-45' : 'group-hover:w-4'
                }`}
              />
              <span
                className={`h-0.5 w-5 rounded-full bg-ink transition-all duration-400 ${
                  menuOpen ? '-translate-y-[3.5px] -rotate-45' : ''
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      {/* Overlay menu — two panels close like sliding doors, then content fades up */}
      <div
        inert={!menuOpen}
        className={`fixed inset-0 z-40 ${menuOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
      >
        {/* Left door. Overlaps the seam by a pixel so no hairline shows between halves. */}
        <div
          className={`absolute inset-y-0 left-0 w-[calc(50%+1px)] bg-paper transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
            menuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        />
        {/* Right door */}
        <div
          className={`absolute inset-y-0 right-0 w-[calc(50%+1px)] bg-paper transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
            menuOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        />

        <div className="relative mx-auto grid h-full max-w-7xl grid-cols-1 items-center gap-16 px-6 pt-24 md:px-10 lg:grid-cols-[1.4fr_1fr]">
          {/* Left panel: links enter from the left, top one first */}
          <nav>
            <ul>
              {nav.map((link, i) => (
                <li key={link.to} className="overflow-hidden">
                  {/* Border lives on the animated element, so it hides with the link */}
                  <Link
                    to={link.to}
                    className="group flex items-baseline gap-6 border-b border-line py-4 transition-all duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
                    style={{
                      opacity: menuOpen ? 1 : 0,
                      transform: menuOpen ? 'none' : 'translateX(-100%)',
                      // Wait for the doors to shut, then cascade down the list
                      transitionDelay: `${menuOpen ? DOORS_CLOSED + i * 130 : 0}ms`,
                    }}
                  >
                    <span className="text-sm font-bold text-brand-deep">{pad(i + 1)}</span>
                    <span className="display text-4xl text-ink transition-colors duration-300 group-hover:text-brand-deep md:text-6xl">
                      {link.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Right panel: blocks enter from the right, on the same cascade */}
          <div className="space-y-8">
            {[
              <>
                <p className="eyebrow">Studio</p>
                <p className="mt-4 max-w-xs leading-relaxed text-ink-dim">{company.address}</p>
              </>,
              <>
                <p className="eyebrow">Enquiries</p>
                <a
                  href={mailHref(company.email)}
                  className="mt-4 block font-display text-2xl font-bold text-ink transition-colors hover:text-brand-deep"
                >
                  {company.email}
                </a>
                {company.phones.map((phone) => (
                  <a
                    key={phone}
                    href={telHref(phone)}
                    className="mt-1 block text-sm font-medium text-ink-dim transition-colors hover:text-brand-deep"
                  >
                    {phone}
                  </a>
                ))}
              </>,
            ].map((block, i) => (
              <div
                key={i}
                className="overflow-hidden transition-all duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  opacity: menuOpen ? 1 : 0,
                  transform: menuOpen ? 'none' : 'translateX(100%)',
                  transitionDelay: `${menuOpen ? DOORS_CLOSED + i * 200 : 0}ms`,
                }}
              >
                {block}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

export default Navbar
