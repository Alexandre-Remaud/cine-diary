import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import DiaryDates from '../DiaryDates.vue'
import type { DiaryDates as Dates } from '@shared/types/diary.d.ts'

const at = (day: string, time = '20:15') => new Date(`${day}T${time}`).toISOString()

const openEditor = async (dates: Dates, saved = true) => {
  const save = vi.fn().mockResolvedValue(saved)
  const wrapper = mount(DiaryDates, { props: { dates, seen: 'vu', saving: false, save } })
  await wrapper.get('button').trigger('click')
  const submit = async () => {
    await wrapper.get('form').trigger('submit')
    await flushPromises()
  }
  return { wrapper, save, submit, inputs: wrapper.findAll('input[type=date]') }
}

const single = { firstWatchedAt: at('2026-03-10'), lastWatchedAt: at('2026-03-10') }
const rewatched = { firstWatchedAt: at('2020-05-01'), lastWatchedAt: at('2026-03-10') }
const unknown = { firstWatchedAt: null, lastWatchedAt: null }

describe('DiaryDates', () => {
  it('moves the only viewing to another day', async () => {
    const { wrapper, save, submit, inputs } = await openEditor(single)
    expect(inputs).toHaveLength(1)
    await inputs[0]!.setValue('2019-07-14')
    await submit()

    const date = at('2019-07-14', '12:00')
    expect(save).toHaveBeenCalledWith({ firstWatchedAt: date, lastWatchedAt: date })
    expect(wrapper.find('form').exists()).toBe(false)
  })

  it('forgets a date, or sets one that was unknown', async () => {
    const forgetting = await openEditor(single)
    await forgetting.wrapper.get('input[type=checkbox]').setValue(true)
    await forgetting.submit()
    expect(forgetting.save).toHaveBeenCalledWith(unknown)

    const { wrapper, save, submit, inputs } = await openEditor(unknown)
    expect(wrapper.text()).toContain('Vu, date inconnue')
    await wrapper.get('input[type=checkbox]').setValue(false)
    await submit()
    expect(save).not.toHaveBeenCalled()
    expect(wrapper.get('[role=alert]').text()).toContain('Choisissez une date')
    await inputs[0]!.setValue('2019-07-14')
    await submit()
    expect(save).toHaveBeenCalledOnce()
  })

  it('edits both viewings apart, and keeps the untouched one as it was', async () => {
    const { save, submit, inputs } = await openEditor(rewatched)
    await inputs[1]!.setValue('2021-01-01')
    await submit()
    expect(save).toHaveBeenCalledWith({
      firstWatchedAt: at('2021-01-01', '12:00'),
      lastWatchedAt: rewatched.lastWatchedAt,
    })
  })

  it('makes a single viewing of two moved to the same day', async () => {
    const { save, submit, inputs } = await openEditor(rewatched)
    await inputs[0]!.setValue('2020-05-01')
    await submit()
    const { firstWatchedAt, lastWatchedAt } = save.mock.lastCall![0]
    expect(firstWatchedAt).toBe(lastWatchedAt)
  })

  it('refuses a first viewing after the last one', async () => {
    const { wrapper, save, submit, inputs } = await openEditor(rewatched)
    await inputs[1]!.setValue('2026-04-01')
    await submit()
    expect(save).not.toHaveBeenCalled()
    expect(wrapper.get('[role=alert]').text()).toContain('doit précéder')
  })

  it('stays open when the save failed', async () => {
    const { wrapper, submit } = await openEditor(single, false)
    await submit()
    expect(wrapper.find('form').exists()).toBe(true)
  })
})
