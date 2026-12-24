(() => {
  const repo = 'Dywxsh/Private-vault';
  const releases = 'https://github.com/' + repo + '/releases';
  const byId = id => document.getElementById(id);
  const button = document.querySelector('.install-download');
  const panel = byId('rilis');
  const link = (url, text) => {
    const a = document.createElement('a');
    a.href = url;
    a.textContent = text;
    return a;
  };

  async function refresh() {
    // Use the GitHub release page even without JS, during API failures or before assets arrive.
    if (button) {
      button.href = releases + '/latest';
      button.textContent = (document.documentElement.lang === 'en' ? 'View the latest APK on GitHub' : 'Lihat APK terbaru di GitHub');
    }
    if (panel) panel.textContent = (document.documentElement.lang === 'en' ? 'Checking for updates…' : 'Memeriksa rilis terbaru…');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch('https://api.github.com/repos/' + repo + '/releases/latest',
        { cache: 'no-store', signal: controller.signal });
      if (!response.ok) throw new Error();
      const release = await response.json();
      const tag = release.tag_name;
      if (release.draft || release.prerelease || !/^v\d+\.\d+\.\d+$/.test(tag)) throw new Error();
      const base = releases + '/download/' + tag + '/';
      const files = (release.assets || []).filter(a => a.state === 'uploaded' && a.size > 0 &&
        a.browser_download_url === base + a.name);
      const apk = files.find(a => /^PrivateVault-v\d+\.\d+\.\d+-code\d+\.apk$/.test(a.name) &&
        a.name.startsWith('PrivateVault-' + tag + '-code'));
      const sum = apk && files.find(a => a.name === apk.name + '.sha256');
      if (panel) {
        const heading = document.createElement('h4');
        heading.textContent = tag + ' · ' + new Date(release.published_at).toLocaleDateString((document.documentElement.lang === 'en' ? 'en-US' : 'id-ID'), { dateStyle: 'long' });
        const notes = document.createElement('p');
        const body = (release.body || '').trim().replace(/^[^\n]*\bversionCode[^\n]*(?:\n|$)/i, '').trim().replace(/^#+ +/gm, '').replace(/\*\*/g, '');
        notes.textContent = body && document.documentElement.lang !== 'en' ? body.slice(0,450) + (body.length > 450 ? '…' : '') :
          (apk && sum ? (document.documentElement.lang === 'en' ? 'Android APK and SHA-256 checksum available.' : 'APK Android dan checksum SHA-256 tersedia.') : (document.documentElement.lang === 'en' ? 'Check APK availability on GitHub.' : 'Periksa ketersediaan APK di GitHub.'));
        panel.replaceChildren(heading, notes);
      }
      if (!apk || !sum) return;
      if (button) {
        button.href = apk.browser_download_url;
        const main = document.querySelector(".get"); if(main){main.href=apk.browser_download_url;main.textContent=(document.documentElement.lang==="en"?"Download APK ":"Unduh APK ")+tag;}
        button.textContent = (document.documentElement.lang === 'en' ? 'Download APK ' : 'Unduh APK ') + tag;
      }
      if (byId('rilis-link')) {
        byId('rilis-link').href = releases + '/tag/' + tag;
        byId('rilis-link').textContent = (document.documentElement.lang === 'en' ? 'Release ' : 'Rilis ') + tag + (document.documentElement.lang === 'en' ? ' · Version code ' : ' · Kode versi ') + apk.name.match(/-code(\d+)/)[1];
        byId('berkas').replaceChildren(link(apk.browser_download_url, (document.documentElement.lang === 'en' ? 'Download APK' : 'Unduh APK')), ' · ',
          link(sum.browser_download_url, (document.documentElement.lang === 'en' ? 'Download SHA-256 checksum' : 'Unduh checksum SHA-256')));
        if (/^sha256:[a-f0-9]{64}$/i.test(apk.digest)) byId('hash-apk').textContent = apk.digest.slice(7);
        byId('perintah-apk').textContent = 'Get-FileHash .\\' + apk.name + ' -Algorithm SHA256\napksigner verify --verbose --print-certs ' + apk.name;
      }
    } catch {
      if (panel) panel.textContent = (document.documentElement.lang === 'en' ? 'Could not check the version. View the latest release on GitHub.' : 'Versi belum dapat diperiksa. Lihat rilis terbaru di GitHub.');
    } finally {
      clearTimeout(timer);
    }
  }
  refresh();
  window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
})();
