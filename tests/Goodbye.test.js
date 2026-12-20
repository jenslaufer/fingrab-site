// The page the extension opens after it is removed (fingrab utils/uninstall.js).
// It asks one question — why — and records the click as a Bing UET event.
// The URL carries no data from the extension, by decision: the privacy policy
// says FinGrab collects no usage data. The reason is the visitor's own answer.
import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createHead } from '@unhead/vue/client'
import { createRouter, createMemoryHistory } from 'vue-router'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import Goodbye, { REASONS } from '../src/components/Goodbye.vue'
import { routes } from '../src/routes.js'
import { STORE_URL, FIREFOX_URL } from '../src/config.js'

const mountPage = () => {
    const head = createHead()
    const wrapper = mount(Goodbye, { global: { plugins: [head] } })
    return { wrapper, head }
}

beforeEach(() => {
    window.uetq = []
})

describe('Goodbye — uninstall survey', () => {
    it('offers one button per reason', () => {
        const { wrapper } = mountPage()
        const buttons = wrapper.findAll('[data-reason]')
        expect(buttons.map(b => b.attributes('data-reason'))).toEqual(REASONS.map(r => r.key))
    })

    it('asks the two questions the survey exists for', () => {
        const keys = REASONS.map(r => r.key)
        // Did the free exports run out, and is this a reinstall (the counter reset)?
        expect(keys).toContain('quota')
        expect(keys).toContain('reinstall')
    })

    it('records a click as one UET event carrying the reason', async () => {
        const { wrapper } = mountPage()
        await wrapper.find('[data-reason="quota"]').trigger('click')
        // Same call shape as the add_to_chrome event in index.html: UET reads
        // its pre-load queue as flat (command, name, params) triples.
        expect(window.uetq).toEqual(
            ['event', 'uninstall_reason', { event_category: 'uninstall', event_label: 'quota' }],
        )
    })

    it('thanks the visitor and takes only one answer', async () => {
        const { wrapper } = mountPage()
        await wrapper.find('[data-reason="price"]').trigger('click')
        expect(wrapper.text()).toMatch(/thank/i)
        expect(wrapper.findAll('[data-reason]')).toHaveLength(0)
        expect(window.uetq).toHaveLength(3)
    })

    it('still records when UET has not loaded yet', async () => {
        delete window.uetq
        const { wrapper } = mountPage()
        await wrapper.find('[data-reason="one_off"]').trigger('click')
        // The UET snippet picks up a queue that already exists.
        expect(window.uetq).toContain('uninstall_reason')
    })

    it('keeps itself out of search results', async () => {
        const { head } = mountPage()
        const { headTags } = await import('@unhead/vue/server').then(m => m.renderSSRHead(head))
        expect(headTags).toMatch(/<meta name="robots" content="noindex/)
    })
})

describe('Goodbye — routing', () => {
    const resolveRoute = async path => {
        const router = createRouter({ history: createMemoryHistory(), routes })
        await router.push(path)
        return router.currentRoute.value
    }

    it.each(['/goodbye', '/goodbye.html'])('%s renders the survey, not the homepage', async path => {
        const route = await resolveRoute(path)
        expect(route.path).toBe(path)
        // vue-router has resolved the lazy import by the time push() settles.
        expect(route.matched.at(-1).components.default).toBe(Goodbye)
    })

    it('is not in the sitemap', () => {
        const sitemap = readFileSync(resolve(process.cwd(), 'public/sitemap.xml'), 'utf-8')
        expect(sitemap).not.toContain('goodbye')
    })
})

describe('Goodbye — after the answer', () => {
    const answered = async () => {
        const { wrapper } = mountPage()
        await wrapper.find('[data-reason="reinstall"]').trigger('click')
        return wrapper
    }

    it('offers a way back for both browsers the extension ships to', async () => {
        const hrefs = (await answered()).findAll('a').map(a => a.attributes('href'))
        expect(hrefs).toContain(STORE_URL)
        expect(hrefs).toContain(FIREFOX_URL)
    })

    // index.html counts every click on a Chrome Web Store link as the
    // add_to_chrome conversion Bing bids on. Someone who just uninstalled is
    // not a new customer.
    it('keeps its reinstall links out of the conversion count', async () => {
        const links = (await answered()).findAll('a')
        for (const a of links) expect(a.attributes()).toHaveProperty('data-no-conversion')

        const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf-8')
        const listener = html.match(/<script>(document\.addEventListener\("click"[\s\S]*?)<\/script>/)[1]
        const fire = link => {
            window.uetq = []
            document.body.innerHTML = ''
            document.body.append(link)
            // eslint-disable-next-line no-new-func
            new Function(listener)()
            link.click()
            return window.uetq.length
        }
        const plain = Object.assign(document.createElement('a'), { href: STORE_URL })
        const marked = Object.assign(document.createElement('a'), { href: STORE_URL })
        marked.setAttribute('data-no-conversion', '')
        expect(fire(plain)).toBeGreaterThan(0)
        expect(fire(marked)).toBe(0)
    })
})

describe('Goodbye — the build', () => {
    // The unit tests render the component; only dist proves GitHub Pages
    // serves a real file (200) instead of the 404.html fallback.
    it('prerenders /goodbye with noindex', () => {
        const html = readFileSync(resolve(process.cwd(), 'dist/goodbye.html'), 'utf-8')
        expect(html).toContain('Why did you leave?')
        expect(html).toMatch(/<meta name="robots" content="noindex/)
    })
})
