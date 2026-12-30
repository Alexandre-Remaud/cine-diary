import { beforeEach, describe, expect, it } from 'vitest'
import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import LoginForm from '../LoginForm.vue'
import api from '@/plugins/axios'
import { useUiStore } from '@/stores/uiStore'

describe('LoginForm', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      const data = { message: 'Email ou mot de passe incorrect' }
      const response = { status: 401, data, statusText: '', headers: {}, config }
      throw new AxiosError('Request failed', undefined, config, null, response)
    }
  })

  it('keeps a refusal in the form, until a field changes', async () => {
    const wrapper = mount(LoginForm, {
      global: {
        mocks: { $router: {}, $route: { query: {} } },
        stubs: { RouterLink: RouterLinkStub },
      },
    })
    await wrapper.get('input[type="email"]').setValue('test@example.com')
    await wrapper.get('input[type="password"]').setValue('wrong')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.get('[role="alert"]').text()).toBe('Email ou mot de passe incorrect')
    expect(useUiStore().toasts).toEqual([])

    await wrapper.get('input[type="password"]').setValue('other')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })
})
