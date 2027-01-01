// Run with "node tests/portal.cjs" in a workspace with Playwright.
// All requests stay local. Mock pages at the games' real paths exercise back navigation.
const {chromium, webkit} = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const site = "https://kwangunlee.github.io/game-platform/";
const sites = {
  drift: "https://kwangunlee.github.io/furball-drift/",
  hanja: "https://kwangunlee.github.io/hanja-magic-adventure-preview/",
  lighthouse: "https://kwangunlee.github.io/lighthouse-detectives/"
};
const saveKeys = ["hanja-preview-95","hanja-preview-95:p2","hanja-preview-95:p3","hanja-preview-95:cur","furball-save"];
const hubKey = "playdock:v1";

async function check(engine, width, height) {
  const executablePath = engine===chromium ? process.env.CHROME_PATH : process.env.WEBKIT_PATH;
  const browser = await engine.launch(executablePath ? {executablePath} : {});
  const errors = [];
  try {
    const page = await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:"reduce"});
    page.setDefaultTimeout(8000);
    const click = selector=>page.locator(selector).click();
    const player = async name=>{
      await page.frameLocator("#player iframe").getByText("Game",{exact:true}).waitFor();
      await page.waitForSelector("#player-loading",{state:"hidden"});
      assert.equal(await page.getAttribute("#player iframe","src"), sites[name]);
      assert.equal(new URL(page.url()).pathname,"/game-platform/");
      assert.equal(await page.locator("main").evaluate(el=>el.inert),true);
      const frame = await page.locator("#player iframe").boundingBox();
      const button = await page.locator("#player-back").boundingBox();
      assert.ok(frame.x>=button.x+button.width || frame.y>=button.y+button.height);
    };
    const returned = async ()=>{
      await page.waitForSelector("#player",{state:"hidden"});
      assert.equal(await page.locator("#player iframe").count(),0);
      assert.equal(await page.locator("main").evaluate(el=>el.inert),false);
    };
    const ids = ()=>page.locator(".quick").evaluateAll(nodes=>nodes.map(n=>n.dataset.open));
    page.on("pageerror",e=>errors.push(e.message));
    await page.route("**/*",route=>{
      const url = route.request().url();
      if(Object.values(sites).includes(url)) return route.fulfill({contentType:"text/html",body:"<p>Game</p>"});
      if(!url.startsWith(site)) return route.abort();
      const file = new URL(url).pathname.slice(new URL(site).pathname.length) || "index.html";
      return route.fulfill({path:path.join(root,file)});
    });
    await page.goto(site);
    await page.evaluate(keys=>keys.forEach((k,i)=>localStorage.setItem(k,"sentinel"+i)),saveKeys);
    assert.deepEqual(await ids(),["lighthouse","hanja","drift"]);
    for(const name of ["drift","hanja","lighthouse"]){
      assert.equal(await page.getAttribute(".hero-content a","href"),sites[name]);
      await click("#next");
    }
    await click("#find");
    await page.fill("#search","한자");
    assert.deepEqual(await ids(),["hanja"]);
    await page.fill("#search","Furball Drift");
    assert.deepEqual(await ids(),["drift"]);
    await page.fill("#search","탐정");
    assert.deepEqual(await ids(),["lighthouse"]);
    await page.fill("#search","없는 게임");
    assert.deepEqual(await ids(),[]);
    await click(".empty a");
    await page.waitForSelector("#feature");
    await click('[data-like="hanja"]');
    await click("#list");
    await page.reload();
    await page.waitForSelector("#library.as-list");
    await click('nav a[href="#favorites"]');
    await page.waitForSelector('#feature',{state:"hidden"});
    assert.deepEqual(await ids(),["hanja"]);
    await click(".summary");
    assert(await page.locator(".shot img").evaluate(async img=>{await img.decode();return img.naturalWidth>500}));
    await page.locator(".dialog-body").evaluate(el=>el.scrollTop=el.scrollHeight);
    await click(".close");
    await click("#profile");
    await click('[data-edit="1"]');
    await page.fill("#nickname","달빛수달");
    await click("#rename .primary");
    await click('[data-slot="1"]');
    assert.deepEqual(await ids(),[]);
    assert.match(await page.getAttribute("#profile","aria-label"),/달빛수달/);
    await click(".empty a");
    await page.waitForSelector("#feature");
    await click(".hero-content .secondary");
    await click("dialog .like");
    await click("dialog .primary");
    await player("drift");
    await click("#player-back");
    await returned();
    await page.waitForSelector("#feature");
    await click('.quick[data-open="hanja"]');
    await player("hanja");
    await page.goBack();
    await returned();
    await page.goForward();
    await player("hanja");
    await click("#player-back");
    await returned();
    await click('nav a[href="#recent"]');
    await page.waitForSelector('#feature',{state:"hidden"});
    assert.deepEqual(await ids(),["hanja","drift"]);
    await page.reload();
    await page.waitForSelector('.game');
    assert.deepEqual(await ids(),["hanja","drift"]);
    await click("#profile");await click('[data-slot="0"]');
    assert.deepEqual(await ids(),[]);
    await click('nav a[href="#favorites"]');
    await page.waitForSelector(".game");
    assert.deepEqual(await ids(),["hanja"]);
    await click('.like');
    assert.deepEqual(await ids(),[]);
    await click('#add');
    await page.fill('#game-name','<새 모험> "게임"');
    await page.fill('#game-url','javascript:alert(1)');
    await click('#link-form .primary');
    assert.match(await page.innerText('#link-error'),/https/);
    await page.fill('#game-url',sites.drift);
    await click('#link-form .primary');
    assert.match(await page.innerText('#link-error'),/이미/);
    const custom = 'https://example.org/game/?v=1&mode=2';
    await page.fill('#game-url',custom);
    await click('#link-form .primary');
    await page.waitForSelector('.custom-cover');
    assert.equal(await page.textContent('.game:first-child strong'),'<새 모험> "게임"');
    assert.equal(await page.getAttribute('.game:first-child .quick','href'),custom);
    assert.equal(await page.locator('.game:first-child .quick').evaluate(a=>{
      const event = new MouseEvent("click",{bubbles:true,cancelable:true});
      let intercepted;
      window.addEventListener("click",e=>{intercepted=e.defaultPrevented;e.preventDefault()},{once:true});
      a.dispatchEvent(event);
      return intercepted;
    }),false);
    assert.equal(await page.locator("#player iframe").count(),0);
    await click('.game:first-child .like');
    await page.reload();
    await page.waitForSelector('.custom-cover');
    await click('#profile');await click('[data-slot="2"]');
    assert.deepEqual(await ids(),['lighthouse','hanja','drift']);
    await click('#profile');await click('[data-slot="0"]');
    await click('.custom-cover');
    await click('#edit-link');
    await page.fill('#game-name','세 번째 게임');
    await click('#link-form .primary');
    assert.equal(await page.textContent('.game:first-child strong'),'세 번째 게임');
    await click('.custom-cover');
    await click('#remove-link');
    await click('#confirm');
    assert.deepEqual(await ids(),['lighthouse','hanja','drift']);
    for(const key of ['install','help']){
      await click('#'+key);
      await page.keyboard.press("Escape");
      await page.waitForSelector('dialog',{state:'hidden'});
    }
    const stored = await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),saveKeys);
    assert.deepEqual(stored, saveKeys.map((_,i)=>"sentinel"+i));
    await page.evaluate(k=>localStorage.setItem(k,'{"profiles": [{}], "active":42}'),hubKey);
    await page.reload();
    await click('.brand');
    await page.waitForSelector('#feature');
    await click('#grid');
    await click("#find");
    await page.fill("#search","한자");
    await click('.quick[data-open="hanja"]');
    await player("hanja");
    await click("#player-back");
    await returned();
    assert.equal(await page.inputValue("#search"),"한자");
    await click("#clear");
    for(const [w,h] of [[320,568],[390,844],[600,360],[768,1024],[820,390],[1024,768],[1366,1024],[1440,960]]){
      await page.setViewportSize({width:w,height:h});
      const overflow = await page.evaluate(async ()=>{
        await document.fonts.ready;
        const elements = Array.from(document.querySelectorAll("nav a,.brand,.primary,.secondary,.quick,.like,#profile,.caption,strong,h1"));
        return elements.filter(el=>el.getBoundingClientRect().right>innerWidth+1 || el.getBoundingClientRect().left<0 || el.scrollWidth>el.clientWidth+2 && el.clientWidth>0).map(el=>el.className+' '+el.textContent);
      });
      assert.deepEqual(overflow,[],w+"px overflow "+overflow);
    }
    assert.deepEqual(errors,[]);
    console.log(engine.name(),"OK — launch, return, search, favorites, recent, profiles, save isolation, 8 sizes");
  } finally {await browser.close();}
}
(async()=>{
  await check(chromium,1024,768);
  await check(webkit,390,844);
})().catch(err=>{console.error(err);process.exitCode=1});
