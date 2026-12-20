<!-- Opened by the browser after FinGrab is removed (fingrab utils/uninstall.js).
     One question, one click, recorded as a Bing UET event. Nothing from the
     extension comes with the URL — see tests/Goodbye.test.js. -->
<template>
    <main class="fg-wrap pt-16 pb-24 md:pt-24 md:pb-32">
        <header class="border-b border-line pb-12">
            <p class="fg-label mb-8">FinGrab removed</p>
            <h1 class="text-display font-semibold">Why did you leave?</h1>
            <p class="mt-8 max-w-measure text-lead text-ink-2">
                One click tells us what to fix first. Nothing from the extension is sent with it.
            </p>
        </header>

        <ul v-if="!answered" class="max-w-measure">
            <li v-for="reason in REASONS" :key="reason.key" class="border-b border-line">
                <button
                    type="button"
                    :data-reason="reason.key"
                    class="w-full py-5 text-left text-ink-2 transition-colors hover:text-accent"
                    @click="answer(reason.key)"
                >
                    {{ reason.label }}
                </button>
            </li>
        </ul>

        <section v-else class="max-w-measure py-12">
            <p class="text-lead text-ink">Thank you — that helps.</p>
            <!-- data-no-conversion: index.html would otherwise count a click
                 here as the add_to_chrome conversion Bing bids on. -->
            <p class="mt-4 text-ink-2">
                Changed your mind? Reinstall FinGrab for
                <a :href="STORE_URL" class="fg-link" data-no-conversion>Chrome</a> or
                <a :href="FIREFOX_URL" class="fg-link" data-no-conversion>Firefox</a>.
            </p>
        </section>
    </main>
</template>

<script>
// Order is the order on the page. `quota` and `reinstall` are the two the
// survey was built for: do people leave when the free exports run out, and do
// they come back to reset the counter (it lives in the extension's storage).
export const REASONS = [
    { key: 'not_working', label: 'It didn’t show up or didn’t work' },
    { key: 'missing_data', label: 'It didn’t have the data I needed' },
    { key: 'one_off', label: 'I only needed it once' },
    { key: 'quota', label: 'My free exports ran out' },
    { key: 'price', label: 'Pro costs too much' },
    { key: 'other_tool', label: 'I use another tool now' },
    { key: 'reinstall', label: 'I’m reinstalling it' },
]
</script>

<script setup>
import { ref } from 'vue'
import { useHead } from '@unhead/vue'
import { FIREFOX_URL, STORE_URL } from '../config.js'

const answered = ref(false)

// The buttons leave the page with the first click, so one answer per visit.
const answer = key => {
    answered.value = true
    // The UET snippet in index.html adopts a queue that exists before it loads.
    window.uetq = window.uetq || []
    window.uetq.push('event', 'uninstall_reason', { event_category: 'uninstall', event_label: key })
}

useHead({
    title: 'FinGrab – Why did you leave?',
    meta: [{ name: 'robots', content: 'noindex' }],
})
</script>
