import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAppLoading } from '@/lib/appLoading'
import { waitUntilProgressIdle, yieldToPaint } from '@/lib/placeFurniture'

describe('placeFurniture helpers', () => {
  beforeEach(() => {
    useAppLoading.getState().clear()
  })

  it('yieldToPaint résout après double rAF', async () => {
    const order: string[] = []
    const p = yieldToPaint().then(() => order.push('yield'))
    order.push('start')
    await p
    expect(order).toEqual(['start', 'yield'])
  })

  it('waitUntilProgressIdle se termine si inactif (grace)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const p = waitUntilProgressIdle(5_000, 50)
    await vi.advanceTimersByTimeAsync(80)
    await p
    vi.useRealTimers()
  })
})
