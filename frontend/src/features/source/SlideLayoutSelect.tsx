import { useId, useState, type ReactNode } from 'react'
import { isSnippetLayout } from '../../../../backend/src/engines/layouts'
import type { SlideLayout } from '../../api'
import './layoutPicker.css'

interface LayoutOption {
  value: SlideLayout | ''
  label: string
  preview: ReactNode
}

const heading = <path className="line" d="M8 9h26" />

const groups: { label: string; animated?: boolean; options: LayoutOption[] }[] =
  [
    {
      label: 'Basics',
      options: [
        { value: '', label: 'Blank', preview: null },
        {
          value: 'title-content',
          label: 'Title and content',
          preview: (
            <>
              {heading}
              <path className="soft-line" d="M14 21h46M14 29h38M14 37h42" />
              <path className="dots" d="M8 21h0M8 29h0M8 37h0" />
            </>
          ),
        },
        {
          value: 'two-column',
          label: 'Two-column',
          preview: (
            <>
              {heading}
              <path
                className="soft-line"
                d="M8 21h28M8 29h24M8 37h27M44 21h28M44 29h22M44 37h26"
              />
            </>
          ),
        },
        {
          value: 'figure',
          label: 'Figure with caption',
          preview: (
            <>
              {heading}
              <rect className="outline" x="22" y="15" width="36" height="18" />
              <path className="soft-line" d="M28 39h24" />
            </>
          ),
        },
        {
          value: 'equation',
          label: 'Equation',
          preview: (
            <>
              {heading}
              <text x="40" y="31">
                E = mc²
              </text>
            </>
          ),
        },
        {
          value: 'theorem',
          label: 'Theorem',
          preview: (
            <>
              {heading}
              <rect className="tint" x="8" y="17" width="64" height="20" />
              <path className="accent-line" d="M13 23h16" />
              <path className="soft-line" d="M13 31h46" />
            </>
          ),
        },
        {
          value: 'code',
          label: 'Code',
          preview: (
            <>
              {heading}
              <path className="accent-line" d="m13 21-4 4 4 4M25 21l4 4-4 4" />
              <path className="soft-line" d="M36 25h28M36 33h18" />
            </>
          ),
        },
        {
          value: 'section',
          label: 'Section',
          preview: <path className="line thick" d="M20 23h40" />,
        },
      ],
    },
    {
      label: 'Designed',
      options: [
        {
          value: 'cover',
          label: 'Cover',
          preview: (
            <>
              <rect className="fill" width="80" height="45" />
              <circle className="on-fill-soft" cx="74" cy="3" r="18" />
              <path className="on-fill" d="M8 20h38" />
              <path className="on-fill thin" d="M8 28h26" />
            </>
          ),
        },
        {
          value: 'agenda',
          label: 'Agenda',
          preview: (
            <>
              {heading}
              <path className="accent-line thin" d="M11 18v20" />
              <path className="accent-dots" d="M11 18h0M11 28h0M11 38h0" />
              <path className="soft-line" d="M20 18h30M20 28h38M20 38h26" />
            </>
          ),
        },
        {
          value: 'statement',
          label: 'Big statement',
          preview: (
            <>
              <path className="accent-line" d="M35 11h10" />
              <path className="line thick" d="M16 20h48M24 28h32" />
              <path className="soft-line" d="M30 37h20" />
            </>
          ),
        },
        {
          value: 'comparison',
          label: 'Comparison',
          preview: (
            <>
              {heading}
              <rect className="tint" x="8" y="15" width="30" height="24" />
              <rect
                className="tint edge"
                x="42"
                y="15"
                width="30"
                height="24"
              />
              <path className="line" d="M13 21h12M47 21h12" />
              <path
                className="soft-line"
                d="M13 28h18M13 34h14M47 28h18M47 34h14"
              />
            </>
          ),
        },
        {
          value: 'metrics',
          label: 'Key metrics',
          preview: (
            <>
              {heading}
              <rect className="tint" x="8" y="15" width="19" height="24" />
              <rect className="tint" x="30.5" y="15" width="19" height="24" />
              <rect className="tint" x="53" y="15" width="19" height="24" />
              <path
                className="accent-line thick"
                d="M13 24h9M35.5 24h9M58 24h9"
              />
              <path
                className="soft-line thin"
                d="M12 32h11M34.5 32h11M57 32h11"
              />
            </>
          ),
        },
        {
          value: 'timeline',
          label: 'Timeline',
          preview: (
            <>
              {heading}
              <path className="accent-line thin" d="M8 23h64" />
              <path
                className="accent-dots"
                d="M16 23h0M32 23h0M48 23h0M64 23h0"
              />
              <path
                className="soft-line"
                d="M12 33h8M28 33h8M44 33h8M60 33h8"
              />
            </>
          ),
        },
        {
          value: 'image-text',
          label: 'Image with text',
          preview: (
            <>
              {heading}
              <rect className="tint" x="8" y="15" width="34" height="24" />
              <path className="fill" d="m13 39 10-13 6 7 4-5 9 11z" />
              <path className="accent-line" d="M48 20h14" />
              <path className="soft-line" d="M48 28h24M48 35h18" />
            </>
          ),
        },
        {
          value: 'takeaways',
          label: 'Takeaways',
          preview: (
            <>
              {heading}
              <rect className="tint" x="8" y="14" width="64" height="7" />
              <rect className="tint" x="8" y="24" width="64" height="7" />
              <rect className="tint" x="8" y="34" width="64" height="7" />
              <path
                className="accent-line thin"
                d="m11 17.5 1.5 1.5 3-3M11 27.5l1.5 1.5 3-3M11 37.5l1.5 1.5 3-3"
              />
              <path
                className="soft-line thin"
                d="M20 17.5h30M20 27.5h38M20 37.5h26"
              />
            </>
          ),
        },
      ],
    },
    {
      label: 'Step by step',
      animated: true,
      options: [
        {
          value: 'reveal-boxes',
          label: 'Reveal boxes',
          preview: (
            <>
              {heading}
              <path className="accent-dots" d="M11 18h0M11 28h0" />
              <rect className="tint edge" x="17" y="14" width="55" height="8" />
              <rect className="tint edge" x="17" y="24" width="55" height="8" />
              <rect className="hidden" x="17" y="34" width="55" height="8" />
            </>
          ),
        },
        {
          value: 'reveal-derivation',
          label: 'Reveal derivation',
          preview: (
            <>
              {heading}
              <rect className="tint edge" x="8" y="14" width="64" height="8" />
              <rect className="tint edge" x="8" y="24" width="64" height="8" />
              <rect className="hidden" x="8" y="34" width="64" height="8" />
              <path className="line thin" d="M12 18h22M12 28h16" />
              <path className="soft-line thin" d="M54 18h14M50 28h18" />
            </>
          ),
        },
      ],
    },
  ]

export function SlideLayoutSelect({ blank = false }: { blank?: boolean }) {
  const id = useId()
  const [selected, setSelected] = useState<SlideLayout | ''>(
    blank ? '' : 'title-content',
  )
  return (
    <fieldset className="layout-picker" role="radiogroup">
      <legend>{blank ? 'Layout' : 'Snippet'}</legend>
      <div className="layout-picker-scroll">
        {groups.map((group) => (
          <div
            key={group.label}
            role="group"
            aria-labelledby={`${id}-${group.label}`}
          >
            <p id={`${id}-${group.label}`} className="layout-picker-heading">
              {group.label}
            </p>
            <div className="layout-picker-grid">
              {group.options
                .filter(({ value }) => blank || isSnippetLayout(value))
                .map(({ value, label, preview }) => {
                  const checked = value === selected
                  return (
                    <label key={value} className="layout-option">
                      <input
                        type="radio"
                        name="layout"
                        value={value}
                        checked={checked}
                        // One Tab stop, also for the dialog's own focus trap.
                        tabIndex={checked ? 0 : -1}
                        data-dialog-initial-focus={
                          (!blank && checked) || undefined
                        }
                        onChange={() => setSelected(value)}
                      />
                      <svg viewBox="0 0 80 45" aria-hidden="true">
                        {preview}
                      </svg>
                      <span>{label}</span>
                      {group.animated && (
                        <span className="layout-option-tag">Animated</span>
                      )}
                    </label>
                  )
                })}
            </div>
          </div>
        ))}
      </div>
    </fieldset>
  )
}
