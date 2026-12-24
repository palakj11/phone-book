import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SearchBar from './SearchBar.vue'

describe('SearchBar', () => {
  it('renders the current value', () => {
    const wrapper = mount(SearchBar, { props: { modelValue: 'Ada' } })

    expect(wrapper.find('input').element.value).toBe('Ada')
  })

  it('emits update:modelValue when typing', async () => {
    const wrapper = mount(SearchBar)

    await wrapper.find('input').setValue('Grace')

    expect(wrapper.emitted('update:modelValue')).toEqual([['Grace']])
  })

  it('emits an empty string when the clear button is clicked', async () => {
    const wrapper = mount(SearchBar, { props: { modelValue: 'Ada' } })

    await wrapper.find('.search-clear').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([['']])
  })
})
