import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ExportYahooFinanceCsv from '../src/components/articles/ExportYahooFinanceCsv.vue'

// 2026-12-11: four "link/sync Yahoo Finance to Excel" queries showed the CSV
// guide ~108 times in 28 days at position 32–40, but the guide never answered
// whether a live link exists. The section answers it honestly.
const mockRouter = {
    install(app) {
        app.component('router-link', { props: ['to'], template: '<a :href="to"><slot /></a>' })
    },
}

describe('CSV guide answers the link/sync question', () => {
    const w = mount(ExportYahooFinanceCsv, { global: { plugins: [mockRouter] } })

    it('has a heading about linking Yahoo Finance to Excel', () => {
        const headings = w.findAll('h2').map(h => h.text())
        expect(headings.some(h => /link/i.test(h) && /Excel/.test(h))).toBe(true)
    })

    it('says there is no official live connection', () => {
        expect(w.text()).toMatch(/no official/i)
    })

    it('never claims FinGrab updates Excel automatically', () => {
        const sentences = w.text().split(/(?<=[.!?:])\s*/).filter(s => s.includes('FinGrab'))
        for (const s of sentences) {
            expect(s).not.toMatch(/\b(live|auto-?refresh|automatically updat\w*|syncs?)\b/i)
        }
    })
})
