import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { setImmediate } from 'node:timers/promises'

const read = name => readFileSync(new URL('../dist/' + name, import.meta.url), 'utf8')
const releases = 'https://github.com/Dywxsh/Private-vault/releases'
const file = 'PrivateVault-v1.5.3-code25.apk'
const asset = name => ({ name, state: 'uploaded', size: 15,
  browser_download_url: releases + '/download/v1.5.3/' + name })
const apk = asset(file)
const assets = [apk, asset(file + '.sha256')]

for (const lang of ['id', 'en']) {
  test(lang + ' keeps both download buttons on the official latest release until both files exist', async () => {
    const html = read(lang === 'id' ? 'index.html' : 'index-en.html')
    for (const [response, direct] of [[null, false], [{assets: [apk]}, false],
        [{assets, prerelease: true}, false], [{assets: [{...apk, browser_download_url: 'https://example.org/file.apk'}, assets[1]]}, false],
        [{assets}, true]]) {
      const buttons = {}
      for (const css of ['get', 'install-download']) {
        const tag = html.match(new RegExp('<a [^>]*class="' + css + '"[^>]*>'))[0]
        const href = tag.match(/href="([^"]+)"/)[1]
        assert.equal(href, releases + '/latest')
        buttons['.' + css] = { href }
      }
      const document = {documentElement: {lang}, getElementById: () => null, querySelector: s => buttons[s]}
      const fetch = async () => {
        if (!response) throw Error('offline')
        return {ok: true, json: async () => ({tag_name: 'v1.5.3', ...response})}
      }
      runInNewContext(read('rilis.js'), {document, fetch, AbortController, setTimeout, clearTimeout,
        window: {addEventListener() {}}})
      await setImmediate()
      for (const button of Object.values(buttons)) {
        assert.equal(button.href, direct ? apk.browser_download_url : releases + '/latest')
        if (direct) assert.equal(button.textContent, (lang === 'id' ? 'Unduh' : 'Download') + ' APK v1.5.3')
      }
    }
  })
}
