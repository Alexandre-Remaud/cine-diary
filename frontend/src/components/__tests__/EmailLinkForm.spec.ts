import { createHash } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import EmailLinkForm from '../EmailLinkForm.vue'
import api from '@/plugins/axios'
import { solveChallenge } from '@/utils/challenge'

const challenge = {
  salt: 'salt',
  hash: createHash('sha256').update('salt.1234').digest('hex'),
  signature: 'signature',
  maxNumber: 5000,
}
const proof = { salt: 'salt', signature: 'signature', number: 1234 }

describe('EmailLinkForm', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    setActivePinia(createPinia())
    vi.spyOn(api, 'get').mockResolvedValue({ data: challenge })
  })

  it('finds the number of the challenge, or says that there is none', async () => {
    expect(await solveChallenge(challenge)).toEqual(proof)
    await expect(solveChallenge({ ...challenge, maxNumber: 100 })).rejects.toThrow()
  })

  it('asks for the link with the proof, then says to read the email', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({})
    const wrapper = mount(EmailLinkForm, { props: { path: 'signup' } })
    await wrapper.get('form').trigger('submit')
    expect(api.get).not.toHaveBeenCalled()

    await wrapper.get('input').setValue('test@example.com')
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper.find('form').exists()).toBe(false))
    expect(post).toHaveBeenCalledWith(
      '/auth/signup',
      { email: 'test@example.com', proof },
      expect.anything(),
    )
    expect(wrapper.text()).toContain('test@example.com')
  })

  it('keeps the email when it could not be sent', async () => {
    vi.spyOn(api, 'post').mockRejectedValue({
      response: { status: 503, data: { message: 'Pas envoyé' } },
    })
    const wrapper = mount(EmailLinkForm, { props: { path: 'forgot-password' } })
    await wrapper.get('input').setValue('test@example.com')
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(wrapper.text()).toContain('Pas envoyé'))
    await flushPromises()
    expect(wrapper.get('input').element.value).toBe('test@example.com')
  })
})
