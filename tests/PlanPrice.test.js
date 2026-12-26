/**
 * The site names what the paid plan costs, and names the price ExtPay sells.
 *
 * Until 2026-12-25 every surface said "then the paid plan" without a number.
 * The price lives once, in PLANS (src/config.js). `npm run verify:prices`
 * holds PLANS against the plans ExtPay sells right now.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createHead } from '@unhead/vue/client'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { PLANS, PLAN_PRICES } from '../src/config.js'
import { priceMismatches } from '../scripts/verify-live-prices.mjs'
import { routes } from '../src/routes.js'
import Home from '../src/components/Home.vue'
import StockPricesInExcel from '../src/components/StockPricesInExcel.vue'

const mockRouter = {
    install(app) {
        app.component('router-link', { props: ['to'], template: '<a :href="to"><slot /></a>' })
    },
}
const global = () => ({ plugins: [mockRouter, createHead()] })
const homeProps = routes.find(r => r.path === '/').props

const live = [
    { unitAmountCents: 2900, currency: 'usd', nickname: 'lifetime', interval: 'once', intervalCount: null },
    { unitAmountCents: 400, currency: 'usd', nickname: 'monthly', interval: 'month', intervalCount: 1 },
]

describe('the paid plan has a price on every surface that mentions it', () => {
    it('reads as a one-time price and a monthly price', () => {
        expect(PLAN_PRICES).toBe('$29 once or $4 per month')
    })

    it('homepage FAQ', () => {
        expect(mount(Home, { props: homeProps, global: global() }).text()).toContain('$29 once or $4 per month')
    })

    it('Excel how-to FAQ', () => {
        expect(mount(StockPricesInExcel, { global: global() }).text()).toContain('$29 once or $4 per month')
    })

    it('llms.txt', () => {
        expect(readFileSync(resolve('dist/llms.txt'), 'utf8')).toContain('$29 once or $4 per month')
    })
})

describe('verify:prices compares the site with ExtPay', () => {
    it('accepts the same plans in any order', () => {
        expect(priceMismatches(PLANS, [...live].reverse())).toEqual([])
    })

    it('reports a changed amount from both sides', () => {
        const changed = [live[0], { ...live[1], unitAmountCents: 900 }]
        expect(priceMismatches(PLANS, changed)).toEqual([
            'the site names 400 usd / month, ExtPay does not sell it',
            'ExtPay sells 900 usd / month, the site does not name it',
        ])
    })

    it('reports a plan in another currency', () => {
        const euro = [{ ...live[0], currency: 'eur' }, live[1]]
        expect(priceMismatches(PLANS, euro)).toHaveLength(2)
    })

    it('reports a plan billed every three months', () => {
        const quarterly = [live[0], { ...live[1], intervalCount: 3 }]
        expect(priceMismatches(PLANS, quarterly)).toHaveLength(2)
    })
})
