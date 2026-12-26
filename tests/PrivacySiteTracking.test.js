// fingrab.app loads Microsoft UET (index.html) and the uninstall survey
// (/goodbye) sends its answer there. The policy said "no tracking of any kind"
// and named only Yahoo and ExtPay — true of the extension, not of the site.
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createHead } from '@unhead/vue/client'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import PrivacyPolicy from '../src/components/PrivacyPolicy.vue'

const text = () => mount(PrivacyPolicy, { global: { plugins: [createHead()] } }).text()

describe('Privacy policy — the website', () => {
    it('names the tracker the site actually loads', () => {
        const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf-8')
        expect(html).toContain('bat.bing.com')
        expect(text()).toMatch(/Microsoft Advertising/)
        expect(text()).toMatch(/Universal Event Tracking|UET/)
    })

    it('says the uninstall survey answer goes there, and nothing from the extension', () => {
        expect(text()).toMatch(/fingrab\.app\/goodbye/)
        expect(text()).toMatch(/extension itself sends nothing/i)
    })

    // Review of #34: "the page cannot tell who you are" was false — UET sets
    // cookies and receives the IP. Do not claim anonymity for the site.
    it('does not claim the site is anonymous', () => {
        expect(text()).toMatch(/cookies/i)
        expect(text()).not.toMatch(/cannot tell who you are/i)
    })
})
