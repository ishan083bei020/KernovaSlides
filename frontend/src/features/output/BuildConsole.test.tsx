import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { BuildConsole } from './BuildConsole'

afterEach(cleanup)

it('shows log times without affecting the level or the line text', () => {
  const timestamp = '2026-01-02T03:04:05.000Z'
  render(
    <BuildConsole
      jobs={[]}
      diagnostics={[]}
      toolchain={null}
      logs={[
        { id: '1', line: '! Undefined control sequence.', timestamp },
        { id: '2', line: 'from an older backend' },
        { id: '3', line: 'unreadable time', timestamp: 'nonsense' },
      ]}
    />,
  )

  const [timed, untimed, invalid] = screen.getAllByRole('listitem')
  expect(timed.dataset.level).toBe('error')
  expect(timed.querySelector('time')?.dateTime).toBe(timestamp)
  expect(timed.querySelector('time')?.textContent).toMatch(/\d+:04:05/)
  expect(screen.getByText('! Undefined control sequence.')).toBeTruthy()
  for (const row of [untimed, invalid]) {
    expect(row.dataset.level).toBe('info')
    expect(row.querySelector('time')).toBeNull()
  }
})
