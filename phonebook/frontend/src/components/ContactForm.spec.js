import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ContactForm from './ContactForm.vue'

const validContact = {
  name: 'Ada Lovelace',
  phone_number: '+919876543210',
  email: 'ada@example.com',
  address: 'London',
}

function fillValidForm(wrapper) {
  return Promise.all([
    wrapper.find('#contact-name').setValue('  Ada Lovelace  '),
    wrapper.find('#contact-phone').setValue('+91 98765 43210'),
    wrapper.find('#contact-email').setValue(' ada@example.com '),
    wrapper.find('#contact-address').setValue(' London '),
  ])
}

describe('ContactForm', () => {
  it('renders all fields and the default submit label', () => {
    const wrapper = mount(ContactForm)

    expect(wrapper.find('#contact-name').exists()).toBe(true)
    expect(wrapper.find('#contact-phone').exists()).toBe(true)
    expect(wrapper.find('#contact-email').exists()).toBe(true)
    expect(wrapper.find('#contact-address').exists()).toBe(true)
    expect(wrapper.find('button[type="submit"]').text()).toContain('Save contact')
  })

  it('shows validation errors for empty required fields', async () => {
    const wrapper = mount(ContactForm)

    await wrapper.find('form').trigger('submit')

    expect(wrapper.text()).toContain('Please enter a name.')
    expect(wrapper.text()).toContain('Please enter a phone number.')
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('rejects a phone number without the +91 country code', async () => {
    const wrapper = mount(ContactForm)
    await wrapper.find('#contact-name').setValue('Ada Lovelace')
    await wrapper.find('#contact-phone').setValue('9876543210')

    await wrapper.find('form').trigger('submit')

    expect(wrapper.text()).toContain('Use +91 followed by 10 digits')
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('rejects an invalid email address', async () => {
    const wrapper = mount(ContactForm)
    await wrapper.find('#contact-name').setValue('Ada Lovelace')
    await wrapper.find('#contact-phone').setValue('+919876543210')
    await wrapper.find('#contact-email').setValue('not-an-email')

    await wrapper.find('form').trigger('submit')

    expect(wrapper.text()).toContain('Enter a valid email address.')
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('emits a normalized payload when the form is valid', async () => {
    const wrapper = mount(ContactForm, { props: { submitLabel: 'Create contact' } })
    await fillValidForm(wrapper)

    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('submit')).toEqual([[validContact]])
  })

  it('treats optional email and address as null when left blank', async () => {
    const wrapper = mount(ContactForm)
    await wrapper.find('#contact-name').setValue('Ada Lovelace')
    await wrapper.find('#contact-phone').setValue('+919876543210')

    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('submit')[0][0]).toEqual({
      name: 'Ada Lovelace',
      phone_number: '+919876543210',
      email: null,
      address: null,
    })
  })

  it('pre-fills inputs from initialContact', () => {
    const wrapper = mount(ContactForm, { props: { initialContact: validContact } })

    expect(wrapper.find('#contact-name').element.value).toBe('Ada Lovelace')
    expect(wrapper.find('#contact-phone').element.value).toBe('+919876543210')
    expect(wrapper.find('#contact-email').element.value).toBe('ada@example.com')
    expect(wrapper.find('#contact-address').element.value).toBe('London')
  })
})
