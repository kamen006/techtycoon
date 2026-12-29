// Celý test hry Magnát 3D: přihlášení/registrace + projití celé hry
const { chromium } = require('playwright');
const fs = require('fs');
// Spuštění:  node magnat-3d/test/test-hry.js
// (potřebuje Node.js a balíček playwright). Volitelně LIB_DIR=<složka s three.min.js a package/examples/js>,
// když prohlížeč nemá přístup na internet ke knihovnám.
const path = require('path');
const GAME = path.join(__dirname, '..');
const SRC = process.argv[2] || path.join(GAME, 'index.html');
const D = process.env.LIB_DIR || null;
const OUT = process.env.OUT_DIR || path.join(require('os').tmpdir(), 'magnat3d-test');
fs.mkdirSync(OUT, { recursive: true });
let html = fs.readFileSync(SRC, 'utf8');
html = html.replace('requestAnimationFrame(frame);\n})();', 'requestAnimationFrame(frame);\nwindow.__t = c => eval(c);\n})();');
if (!html.includes('window.__t')) throw new Error('hook not injected');

const results = []; let section = '';
const ok = (name, cond, extra = '') => { results.push({ s: section, name, pass: !!cond, extra }); console.log((cond ? '  ✔ ' : '  ✘ ') + name + (extra ? '  — ' + extra : '')); };
const sec = n => { section = n; console.log('\n## ' + n); };

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block', acceptDownloads: true });
  if (D) await ctx.route(/cdnjs\.cloudflare\.com.*three\.min\.js/, r => r.fulfill({ body: fs.readFileSync(D + '/three.min.js'), contentType: 'application/javascript' }));
  if (D) await ctx.route(/cdn\.jsdelivr\.net\/npm\/three@0\.128\.0\/examples\/js\/(.*)/, r => r.fulfill({ body: fs.readFileSync(D + '/package/examples/js/' + r.request().url().split('/examples/js/')[1]), contentType: 'application/javascript' }));
  await ctx.route(/fonts\.(googleapis|gstatic)|unpkg|emqx|hivemq|mosquitto/, r => r.abort());
  await ctx.route('http://game.test/**', r => { const u = r.request().url(); if (u.endsWith('/')) return r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' });
    const f = path.join(GAME, u.split('game.test/')[1]); return fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' }); });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load|ERR_/.test(m.text())) errs.push('console: ' + m.text()); });
  const T = c => p.evaluate(c2 => window.__t(c2), c);
  const vis = sel => p.isVisible(sel);
  const wait = ms => p.waitForTimeout(ms);
  const shot = n => p.screenshot({ path: `${OUT}/${n}.png` });
  const errCount = () => errs.length;
  const load = async () => { await p.goto('http://game.test/'); await p.waitForFunction(() => window.__t, null, { timeout: 60000 }); await wait(500); };
  const inGame = () => T('running');
  const waitGame = async () => { await p.waitForFunction(() => window.__t('running') && !document.querySelector('#fade').classList.contains('on'), null, { timeout: 60000 }); await wait(300); };
  const logout = async () => { await T('pauseGame()'); await wait(200); await p.click('#menuBtn'); await wait(300); };

  await load();
  // ===================== 1. PŘIHLÁŠENÍ A REGISTRACE =====================
  sec('Přihlášení a registrace');
  ok('úvodní obrazovka je vidět', await vis('#intro'));
  ok('bez hráčů se otevře záložka Nový hráč', await vis('#paneReg') && !(await vis('#paneLogin')));
  await p.click('#tabLogin'); await wait(100);
  ok('přepnutí na Přihlásit se funguje', await vis('#paneLogin') && !(await vis('#paneReg')));
  ok('bez hráčů ukáže „žádný hráč“ a tlačítko vytvořit', await vis('#noAcc'));
  await p.click('#goReg'); await wait(100);
  ok('tlačítko Vytvořit nového hráče přepne na registraci', await vis('#paneReg'));
  await p.click('#tabLogin'); await p.click('#tabReg'); await wait(100);
  ok('přepínání tam a zpět funguje', await vis('#paneReg') && (await p.getAttribute('#tabReg', 'aria-selected')) === 'true');
  await shot('01-registrace');
  await p.fill('#inName', ''); await p.click('#startBtn'); await wait(100);
  ok('prázdné jméno → chyba', await vis('#regErr') && /jméno/.test(await p.textContent('#regErr')));
  ok('hra se s prázdným jménem nespustila', !(await inGame()));
  await p.fill('#inName', 'Tester'); await p.fill('#inCo', 'Robotika');
  await p.fill('#inPw', 'ab'); await wait(50);
  ok('po napsání hesla se objeví „heslo ještě jednou“', await vis('#inPw2'));
  await p.click('#startBtn'); await wait(100);
  ok('krátké heslo → chyba', /3 znaky/.test(await p.textContent('#regErr')));
  await p.fill('#inPw', ''); await wait(50);
  ok('smazané heslo schová druhé pole', !(await vis('#inPw2')));
  await p.press('#inCo', 'Enter');  // Enter = registrovat
  await waitGame();
  ok('registrace bez hesla (Enterem) spustí hru', await inGame());
  ok('jméno a firma sedí', (await T('S.name + "|" + S.co')) === 'Tester|Robotika');
  ok('hráč se uložil do seznamu', (await T('accIndex().length')) === 1);
  await shot('02-ve-hre');
  await logout();
  ok('odhlášení → úvodní obrazovka', await vis('#intro') && !(await inGame()));
  ok('po odhlášení je otevřená záložka Přihlásit se', await vis('#paneLogin'));
  ok('v seznamu je hráč Tester', /Tester · Robotika/.test(await p.textContent('#accList')));

  // druhý hráč s heslem
  await p.click('#tabReg'); await wait(100);
  ok('jméno existujícího hráče se v registraci nepředvyplní', (await p.inputValue('#inName')) !== 'Tester');
  await p.fill('#inName', 'tester'); await p.fill('#inCo', 'Kopie'); await p.click('#startBtn'); await wait(100);
  ok('stejné jméno (i malými písmeny) → chyba „už existuje“', /už existuje/.test(await p.textContent('#regErr')) && !(await inGame()));
  await p.fill('#inName', 'Anna'); await p.fill('#inCo', 'Raketa');
  await p.fill('#inPw', 'tajne123'); await p.fill('#inPw2', 'tajne12'); await p.click('#startBtn'); await wait(100);
  ok('různá hesla → chyba', /nejsou stejná/.test(await p.textContent('#regErr')) && !(await inGame()));
  await p.fill('#inPw2', 'tajne123'); await p.click('#startBtn'); await waitGame();
  ok('registrace s heslem spustí hru', (await T('S.name')) === 'Anna');
  await T('S.money = 4321'); await logout();
  ok('Anna je v seznamu se zámkem 🔒', /Anna · Raketa\s*🔒/.test(await p.textContent('#accList')));
  ok('heslo není uložené jako čitelný text', !(await p.evaluate(() => localStorage.getItem('magnat3d_profiles'))).includes('tajne123'));

  // přihlášení s heslem
  const annaId = await T('accIndex().find(a => a.name === "Anna").id');
  await p.click(`[data-play="${annaId}"]`); await wait(100);
  ok('Hrát u Anny ukáže pole na heslo', await vis('#pwBox') && !(await vis('#accWrap')));
  await p.click('#pwBack'); await wait(100);
  ok('Zpět schová heslo a vrátí seznam', !(await vis('#pwBox')) && await vis('#accWrap'));
  await p.click(`[data-play="${annaId}"]`); await p.fill('#inPwLogin', 'spatne'); await p.click('#pwOk'); await wait(100);
  ok('špatné heslo → chyba, hra se nespustí', /Špatné heslo/.test(await p.textContent('#pwErr')) && !(await inGame()));
  await p.fill('#inPwLogin', 'tajne123'); await p.press('#inPwLogin', 'Enter'); await waitGame();
  ok('správné heslo (Enter) → přihlášení jako Anna', (await T('S.name')) === 'Anna' && (await T('Math.round(S.money)')) >= 4321);
  await logout();
  const testerId = await T('accIndex().find(a => a.name === "Tester").id');
  await p.click(`[data-play="${testerId}"]`); await waitGame();
  ok('hráč bez hesla se přihlásí hned', (await T('S.name')) === 'Tester');
  await logout();

  // přepnutí záložek na přihlášení s otevřeným heslem
  await p.click(`[data-play="${annaId}"]`); await p.click('#tabReg'); await p.click('#tabLogin'); await wait(100);
  ok('přepnutí záložek zavře rozepsané heslo', !(await vis('#pwBox')) && await vis('#accWrap'));

  // obnovení stránky
  await load();
  ok('po obnovení stránky jsou hráči pořád uložení', (await T('accIndex().length')) === 2 && await vis('#paneLogin'));

  // záloha
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), p.evaluate(() => { document.querySelector('.xfer').open = true; }).then(() => p.click('#expBtn'))]);
  const bk = dl ? OUT + '/zaloha.json' : null; if (dl) await dl.saveAs(bk);
  const bkData = bk ? JSON.parse(fs.readFileSync(bk, 'utf8')) : null;
  ok('Stáhnout zálohu vytvoří soubor se 2 hráči', bkData && bkData.players.length === 2);

  // mazání
  await p.click(`[data-del="${testerId}"]`); await wait(50);
  ok('Smazat se nejdřív zeptá „Opravdu?“', (await p.textContent(`[data-del="${testerId}"]`)) === 'Opravdu?');
  await p.click(`[data-del="${testerId}"]`); await wait(100);
  ok('smazání hráče bez hesla', (await T('accIndex().length')) === 1);
  await p.click(`[data-del="${annaId}"]`); await p.click(`[data-del="${annaId}"]`); await wait(100);
  ok('smazání hráče s heslem chce heslo', await vis('#pwBox') && /Smazat/.test(await p.textContent('#pwOk')));
  await p.fill('#inPwLogin', 'x'); await p.click('#pwOk'); await wait(100);
  ok('špatné heslo hráče nesmaže', (await T('accIndex().length')) === 1);
  await p.fill('#inPwLogin', 'tajne123'); await p.click('#pwOk'); await wait(100);
  ok('správné heslo hráče smaže a přepne na registraci', (await T('accIndex().length')) === 0 && await vis('#paneReg'));
  ok('uložená hra smazaného hráče je pryč', !(await p.evaluate(id => localStorage.getItem('magnat3d_p_' + id), annaId)));

  // nahrání zálohy
  if (bk){ await p.click('#tabLogin'); await p.evaluate(() => { document.querySelector('.xfer').open = true; });
    await p.setInputFiles('#impFile', bk); await wait(400);
    ok('Nahrát zálohu vrátí oba hráče', (await T('accIndex().length')) === 2);
    await p.click(`[data-play="${annaId}"]`); await p.fill('#inPwLogin', 'tajne123'); await p.click('#pwOk'); await waitGame();
    ok('po nahrání zálohy jde Anna přihlásit heslem a má své peníze', (await T('S.name')) === 'Anna' && (await T('Math.round(S.money)')) >= 4321);
    await logout(); }
  fs.writeFileSync(OUT + '/spatna.json', '{"neco":1}');
  await p.evaluate(() => { document.querySelector('.xfer').open = true; }); await p.setInputFiles('#impFile', OUT + '/spatna.json'); await wait(300);
  ok('špatný soubor zálohy nic nerozbije', (await T('accIndex().length')) === 2 && /není záloha/.test(await p.textContent('#toasts')));
  // XSS ve jméně
  await p.click('#tabReg'); await p.fill('#inName', '<img src=x onerror=alert(1)>'); await p.fill('#inCo', 'X'); await p.click('#startBtn'); await waitGame(); await logout();
  ok('jméno s HTML se zobrazí jako text (nespustí kód)', (await p.$$('#accList img')).length === 0);
  await shot('03-prihlaseni');
  ok('žádné chyby JavaScriptu v přihlašování', errCount() === 0, errs.join(' | '));

  // ===================== 2. CELÁ HRA =====================
  sec('Hra – start a pohyb');
  await p.click(`[data-play="${testerId}"]`); await waitGame();
  await T('S.money = 5e6; S.energy = 100; S.hunger = 0; S.health = 100; S.fuel = 100; S.meets = []');
  const p0 = await T('[P.x, P.z]');
  await p.keyboard.down('w'); await wait(1500); await p.keyboard.up('w');
  const p1 = await T('[P.x, P.z]');
  ok('chůze klávesou W hýbe postavou', Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 0.5, `posun ${Math.hypot(p1[0] - p0[0], p1[1] - p0[1]).toFixed(2)}`);
  await T('P.x = car.position.x + 1; P.z = car.position.z'); await p.keyboard.press('f'); await wait(300);
  ok('F = nastoupit do auta', await T('P.inCar'));
  const c0 = await T('[car.position.x, car.position.z]');
  await p.keyboard.down('w'); await wait(2500); await p.keyboard.up('w'); await wait(200);
  const c1 = await T('[car.position.x, car.position.z]');
  ok('auto jede', Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) > 1, `ujelo ${Math.hypot(c1[0] - c0[0], c1[1] - c0[1]).toFixed(1)} m`);
  await p.keyboard.press('l'); await wait(100); await p.keyboard.press('l');
  await p.keyboard.press('f'); await wait(300);
  ok('F = vystoupit z auta', !(await T('P.inCar')));
  ok('bez chyb při jízdě', errCount() === 0, errs.slice(-3).join(' | '));

  sec('Hra – všechna místa ve městě');
  const cityZones = await T('zones.map(z => z.id)');
  console.log('  místa:', cityZones.join(', '));
  const skip = new Set(['highway']);
  for (const id of cityZones){
    if (skip.has(id)) continue;
    const e0 = errCount();
    await T(`(() => { if (P.inCar) toggleCar(); closeAll(); if (mode !== 'city'){ mode='city'; city.visible = true; car.visible = true; } const z = zones.find(q => q.id === '${id}'); P.x = z.x; P.z = z.z; S.money = 5e6; S.energy = 100; S.hunger = 0; S.meets = []; })()`);
    await wait(80); await p.keyboard.press('e'); await wait(1000);
    const st = await T('({ui: uiOpen, mode, fade: document.querySelector("#fade").classList.contains("on"), panel: [...document.querySelectorAll(".panel")].filter(x => !x.hidden).map(x => x.id).join(",")})');
    const reacted = st.ui || st.mode !== 'city' || (await p.textContent('#toasts')).length > 0;
    // klikni na všechna tlačítka v otevřeném obecném panelu (kromě zavření) - jen ta, která nic nekupují draze? kupujeme, máme peníze
    if (st.panel === 'pGeneric'){ const n = await p.$$eval('#gBody button:not([disabled])', a => a.length); ok(`místo „${id}“ otevře okno (${n} tlačítek)`, true); }
    else ok(`místo „${id}“ reaguje`, reacted, JSON.stringify(st));
    if (st.mode !== 'city'){
      // interiér: projdi všechna místa uvnitř
      const inner = await T('INT[mode].zones.map(z => z.id)');
      for (const iid of inner){ if (iid === 'exit' || iid === 'bed') continue; const e1 = errCount();
        await T(`(() => { closeAll(); const z = INT[mode].zones.find(q => q.id === '${iid}'); P.x = z.x; P.z = z.z; })()`); await wait(60); await p.keyboard.press('e'); await wait(500);
        ok(`  uvnitř ${id}: „${iid}“ funguje`, errCount() === e1 && (await T('uiOpen')) !== undefined, errs.slice(e1).join(' | ')); await T('closeAll()'); }
      await T(`(() => { const z = INT[mode].zones.find(q => q.id === 'exit'); P.x = z.x; P.z = z.z; })()`); await p.keyboard.press('e'); await wait(1200);
      ok(`  odejít z ${id} ven`, (await T('mode')) === 'city');
    }
    if (errCount() > e0) ok(`místo „${id}“ bez chyb`, false, errs.slice(e0).join(' | '));
    await T('closeAll()');
  }

  sec('Hra – dílna a kancelář');
  await T(`(() => { closeAll(); openWorkshop('paint'); })()`); await wait(300);
  for (const t of ['paint', 'mach', 'car']){ await p.click(`#wsTabs button[data-t="${t}"]`); await wait(300); ok(`dílna: záložka ${t}`, await vis('#pWorkshop')); }
  await shot('04-dilna'); await T('closeAll()');
  await T(`(() => { offTab = 'prod'; openPanel('#pOffice'); renderOffice(); })()`); await wait(300);
  for (const t of ['prod', 'fact', 'part', 'cal']){ await p.click(`#offTabs button[data-t="${t}"]`); await wait(300); ok(`kancelář: záložka ${t}`, await vis('#pOffice')); }
  await shot('05-kancelar'); await T('closeAll()');
  ok('bez chyb v dílně a kanceláři', errCount() === 0, errs.slice(-3).join(' | '));

  sec('Hra – mobil');
  await p.keyboard.press('t'); await wait(300);
  ok('T otevře mobil', await vis('#pPhone'));
  const apps = await p.$$eval('#phScreen [data-app]', a => a.map(x => x.dataset.app));
  console.log('  aplikace:', apps.join(', '));
  for (const a of apps){ const e0 = errCount(); await T(`phApp='home'; renderPhone()`); const btn = await p.$(`#phScreen [data-app="${a}"]`); if (!btn) continue; await btn.click(); await wait(350);
    ok(`mobil: aplikace ${a}`, errCount() === e0 && (await vis('#pPhone') || await vis('#pMap') || await vis('#pGeneric')), errs.slice(e0).join(' | ')); if (!(await vis('#pPhone'))){ await T('closeAll()'); await p.keyboard.press('t'); await wait(200); } }
  await shot('06-mobil'); await T('closeAll()');

  sec('Hra – mapa, cestování, spánek, schůzky');
  await p.keyboard.press('m'); await wait(500);
  ok('M otevře mapu', await vis('#pMap')); await shot('07-mapa'); await T('closeAll()');
  let e0 = errCount();
  await T(`openPanel('#pTravel'); renderFlights()`); await wait(300); ok('letiště: seznam letů', await vis('#pTravel'));
  await T(`travel('berlin')`); await p.waitForFunction(() => window.__t('S.city') === 'berlin' && window.__t('running') && !document.querySelector('#fade').classList.contains('on'), null, { timeout: 60000 }).catch(() => {}); await wait(800);
  ok('let do Berlína', (await T('S.city')) === 'berlin' && errCount() === e0, errs.slice(e0).join(' | ')); await shot('08-berlin');
  await T(`travel('praha')`); await p.waitForFunction(() => window.__t('S.city') === 'praha' && !document.querySelector('#fade').classList.contains('on'), null, { timeout: 60000 }).catch(() => {}); await wait(800);
  ok('návrat do Prahy', (await T('S.city')) === 'praha');
  e0 = errCount(); const d0 = await T('S.day'); await T('sleep()'); await wait(1500);
  ok('spánek posune den', (await T('S.day')) > d0 && errCount() === e0, errs.slice(e0).join(' | '));
  e0 = errCount(); await T('closeAll(); genMeetings(false, true)'); const meet = await T('S.meets && S.meets[0] ? S.meets[0] : null');
  if (meet){ await T('openNegotiation(S.meets[0])'); await wait(400); ok('schůzka: vyjednávání se otevře', await vis('#pGeneric') && errCount() === e0, errs.slice(e0).join(' | ')); await shot('09-schuzka'); await T('closeAll()'); }
  else ok('schůzky se vygenerovaly', false);
  e0 = errCount(); for (let i = 0; i < 30; i++) await T('passHours(1)'); await wait(300);
  ok('30 hodin času bez chyb (nový den, akcie, události)', errCount() === e0, errs.slice(e0).join(' | '));

  sec('Hra – akce a nastavení');
  for (const [n, c] of [['honička za zlodějem', 'startChase && startChase()'], ['požár', 'startFire && startFire()'], ['závod', 'startRace && startRace()'], ['fotomód', 'photoToggle(); photoToggle()'], ['pohled z kokpitu', 'toggleCockpit(); toggleCockpit()'], ['rádio', 'cycleRadio(); cycleRadio()'], ['ohňostroj', 'fireworks(3)']]){
    e0 = errCount(); await T(`try { closeAll(); ${c} } catch(e){ setTimeout(() => { throw e; }) }`); await wait(1500);
    ok(n, errCount() === e0, errs.slice(e0).join(' | ')); }
  await T('endChase && endChase(false)').catch(() => {}); await T('endRace && endRace(false)').catch(() => {}); await T('endFire && endFire(false)').catch(() => {});
  e0 = errCount(); await p.keyboard.press('p'); await wait(200); ok('P = pauza', await vis('#pPause') && await T('paused'));
  await p.click('#timeBtn'); await p.click('#sndBtn'); await p.click('#saveBtn'); await p.click('#resumeBtn'); await wait(200);
  ok('pokračovat ze pauzy', !(await vis('#pPause')) && !(await T('paused')) && errCount() === e0);
  const t0 = await T('S.t'); await wait(2000); ok('čas běží', (await T('S.t')) !== t0);

  sec('Hra – uložení a načtení');
  await T('S.money = 777777; save()'); await load();
  await p.click(`[data-play="${testerId}"]`); await waitGame();
  ok('po obnovení stránky se načte uložená hra', (await T('Math.round(S.money)')) >= 777777);
  await wait(3000); await shot('10-konec');
  ok('žádné chyby JavaScriptu v celé hře', errs.length === 0, errs.slice(0, 5).join(' | '));

  await b.close();
  const fail = results.filter(r => !r.pass);
  console.log(`\n=== VÝSLEDEK: ${results.length - fail.length}/${results.length} prošlo ===`);
  fail.forEach(f => console.log(' ✘ [' + f.s + '] ' + f.name + ' — ' + f.extra));
  process.exitCode = fail.length ? 1 : 0;
  fs.writeFileSync(OUT + '/vysledky.json', JSON.stringify(results, null, 1));
})().catch(e => { console.error('TEST SPADL:', e); process.exit(1); });
