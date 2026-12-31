import { useTheme } from '../hooks/useTheme.js'

const RAY_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315]

/**
 * One drawing that changes from sun to moon: the rays turn and shrink, the disc grows, and
 * a second circle slides over it to leave a crescent. The movement is in index.css.
 */
export default function ThemeToggle() {
  const [theme, toggle] = useTheme()

  return (
    <button
      type="button"
      role="switch"
      aria-checked={theme === 'dark'}
      aria-label="Dark mode"
      title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={toggle}
      className="theme-toggle grid size-11 place-items-center rounded-full border border-line bg-surface text-amber-600 hover:bg-canvas dark:text-link"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6">
        <mask id="crescent">
          <rect width="24" height="24" fill="white" />
          <circle className="theme-shadow" cx="12" cy="12" r="6.5" fill="black" />
        </mask>
        <circle className="theme-disc" cx="12" cy="12" r="4.5" fill="currentColor" mask="url(#crescent)" />
        <g className="theme-rays" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {RAY_ANGLES.map((angle) => (
            <line key={angle} x1="12" y1="2" x2="12" y2="4" transform={`rotate(${angle} 12 12)`} />
          ))}
        </g>
      </svg>
    </button>
  )
}
