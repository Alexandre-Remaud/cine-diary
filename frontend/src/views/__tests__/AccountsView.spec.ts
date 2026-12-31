import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import AccountsView from '../AccountsView.vue'
import api from '@/plugins/axios'

const account = {
  id: 1,
  email: 'one@example.com',
  nickname: 'Un',
  createdAt: '2026-01-01T12:00:00.000Z',
  lastSeenAt: '2026-03-09T12:00:00.000Z',
  movies: 3,
  shows: 1,
  inProgress: 2,
  toWatch: 4,
  ratings: 2,
}

const mountView = async () => {
  const wrapper = mount(AccountsView, { global: { stubs: { RouterLink: RouterLinkStub } } })
  await flushPromises()
  return wrapper
}

describe('AccountsView', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    setActivePinia(createPinia())
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-03-10T12:00:00.000Z') })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('sums up all the accounts, then shows each one', async () => {
    const other = { ...account, id: 2, email: 'two@example.com', nickname: null }
    vi.spyOn(api, 'get').mockResolvedValue({
      data: [
        account,
        { ...other, lastSeenAt: '2026-01-02T12:00:00.000Z' },
        { ...other, id: 3, email: 'three@example.com', lastSeenAt: null },
      ],
    })
    const wrapper = await mountView()

    const totals = wrapper
      .get('dl')
      .findAll('dd')
      .map((figure) => figure.text())
    expect(totals).toEqual(['3', '1', '12', '12', '6'])
    const rows = wrapper.findAll('li').map((row) => row.text())
    expect(rows[0]).toContain('Un')
    expect(rows[0]).toContain('one@example.com')
    expect(rows[0]).toContain('Inscrit le 1 janvier 2026 · Dernière visite hier')
    expect(rows[1]).toContain('Dernière visite le 2 janvier 2026')
    expect(rows[2]).toContain('Pas de visite récente')
  })

  it('offers to try again after a failure', async () => {
    vi.spyOn(api, 'get').mockRejectedValueOnce(new Error('down'))
    const wrapper = await mountView()
    expect(wrapper.text()).toContain('Erreur lors du chargement des comptes')

    vi.spyOn(api, 'get').mockResolvedValue({ data: [account] })
    await wrapper.findAll('button').at(-1)!.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('one@example.com')
  })
})
