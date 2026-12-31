import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import ProfileView from '../ProfileView.vue'
import api from '@/plugins/axios'
import { useAuthStore } from '@/stores/authStore'
import { useDiaryStore } from '@/stores/diaryStore'

const user = { id: 1, email: 'test@example.com', nickname: null, isAdmin: false }
const entry = {
  mediaType: 'movie',
  tmdbId: 550,
  seasonNumber: null,
  title: 'Fight Club',
  posterPath: null,
  firstWatchedAt: null,
  lastWatchedAt: null,
  rating: 8,
  comment: null,
}

const mountView = async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/register', name: 'Register', component: { template: '<p />' } },
      { path: '/:path(.*)*', component: { template: '<p />' } },
    ],
  })
  await router.push('/profile')
  const wrapper = mount(ProfileView, { global: { plugins: [router] } })
  await flushPromises()
  const getButton = (text: string) =>
    wrapper.findAll('button').find((button) => button.text() === text)
  return { wrapper, router, getButton }
}

describe('ProfileView', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    setActivePinia(createPinia())
    useAuthStore().user = { ...user }
    vi.spyOn(api, 'get').mockResolvedValue({ data: [entry] })
  })

  it('sums up the diary, with a link to the details', async () => {
    const { wrapper } = await mountView()
    expect(wrapper.get('dl').text()).toContain('Film1')
    expect(wrapper.find('a[href="/journal/bilan"]').exists()).toBe(true)
  })

  it('saves the nickname, then shows it instead of the email', async () => {
    const patch = vi
      .spyOn(api, 'patch')
      .mockResolvedValue({ data: { user: { ...user, nickname: 'Alex' } } })
    const { wrapper } = await mountView()

    await wrapper.get('input[autocomplete="nickname"]').setValue('Alex')
    await wrapper.findAll('form')[0]!.trigger('submit')
    await flushPromises()
    expect(patch).toHaveBeenCalledWith('/auth/me', { nickname: 'Alex' }, expect.anything())
    expect(wrapper.get('h1').text()).toBe('Alex')
    expect(useAuthStore().displayName).toBe('Alex')
  })

  it('only offers to invite people to the administrator, with a link to copy', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { invitation: 'abc' } })
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const guest = await mountView()
    expect(guest.getButton('Inviter quelqu’un')).toBeUndefined()

    useAuthStore().user = { ...user, isAdmin: true }
    const { getButton } = await mountView()
    await getButton('Inviter quelqu’un')!.trigger('click')
    await flushPromises()
    expect(post.mock.calls[0]![0]).toBe('/auth/invitations')
    await getButton('Copier le lien')!.trigger('click')
    expect(writeText).toHaveBeenCalledWith(`${location.origin}/register?invitation=abc`)
    vi.unstubAllGlobals()
  })

  it('only sends a new password that is valid and confirmed', async () => {
    const put = vi.spyOn(api, 'put').mockResolvedValue({})
    const { wrapper } = await mountView()
    const form = wrapper.findAll('form')[1]!
    const fields = form.findAll('input')
    const submit = async (values: string[]) => {
      for (const [index, value] of values.entries()) await fields[index]!.setValue(value)
      await form.trigger('submit')
      await flushPromises()
    }

    await submit(['', 'abcdef1!', 'abcdef1!'])
    await submit(['current', 'abcdefgh', 'abcdefgh'])
    await submit(['current', 'abcdef1!', 'abcdef1?'])
    expect(put).not.toHaveBeenCalled()

    await submit(['current', 'abcdef1!', 'abcdef1!'])
    expect(put).toHaveBeenCalledWith(
      '/auth/password',
      {
        currentPassword: 'current',
        newPassword: 'abcdef1!',
      },
      expect.anything(),
    )
    expect(fields.map((field) => field.element.value)).toEqual(['', '', ''])
  })

  it('deletes the account after a confirmation with the password', async () => {
    const del = vi.spyOn(api, 'delete').mockResolvedValue({})
    const { wrapper, router, getButton } = await mountView()

    await getButton('Supprimer mon compte')!.trigger('click')
    const form = wrapper.findAll('form')[2]!
    await form.trigger('submit')
    expect(del).not.toHaveBeenCalled()

    await form.get('input').setValue('current')
    await form.trigger('submit')
    await flushPromises()
    expect(del).toHaveBeenCalledWith('/auth/me', {
      data: { password: 'current' },
      errorInForm: true,
    })
    expect(useAuthStore().user).toBeNull()
    expect(useDiaryStore().entries).toEqual([])
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('keeps the account when the deletion is refused', async () => {
    vi.spyOn(api, 'delete').mockRejectedValue({ response: { status: 400 } })
    const { wrapper, getButton } = await mountView()

    await getButton('Supprimer mon compte')!.trigger('click')
    const form = wrapper.findAll('form')[2]!
    await form.get('input').setValue('wrong')
    await form.trigger('submit')
    await flushPromises()
    expect(useAuthStore().user).not.toBeNull()
    expect(useDiaryStore().entries).toHaveLength(1)
  })
})
