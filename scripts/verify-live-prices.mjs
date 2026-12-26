// Compare the prices the site names (PLANS) with the plans ExtPay sells.
// Exit 0 = same, 1 = different, 2 = could not tell.
import { pathToFileURL } from 'node:url'
import { PLANS } from '../src/config.js'

const PLANS_URL = 'https://extensionpay.com/extension/fingrab/api/v2/current-plans'

const siteKey = p => `${p.amountCents} ${p.currency} / ${p.interval}`
const liveKey = p => {
    const every = (p.intervalCount ?? 1) === 1 ? '' : `${p.intervalCount} `
    return `${p.unitAmountCents} ${p.currency} / ${every}${p.interval}`
}

export function priceMismatches(sitePlans, livePlans) {
    const site = sitePlans.map(siteKey)
    const live = livePlans.map(liveKey)
    return [
        ...site.filter(k => !live.includes(k)).map(k => `the site names ${k}, ExtPay does not sell it`),
        ...live.filter(k => !site.includes(k)).map(k => `ExtPay sells ${k}, the site does not name it`),
    ]
}

async function main() {
    const response = await fetch(PLANS_URL, { signal: AbortSignal.timeout(30_000) })
    if (!response.ok) throw new Error(`ExtPay answered ${response.status}`)
    const mismatches = priceMismatches(PLANS, await response.json())
    if (mismatches.length === 0) {
        console.log(`OK: site and ExtPay agree on ${PLANS.map(p => p.label).join(' and ')}.`)
        return 0
    }
    mismatches.forEach(m => console.error(`MISMATCH: ${m}`))
    return 1
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
    process.exitCode = await main().catch(error => {
        console.error(`UNKNOWN: ${error.message}`)
        return 2
    })
}
