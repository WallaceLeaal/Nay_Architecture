import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { extname } from "node:path";

const env = {...process.env, SITE_URL:"https://teste.example.org",WHATSAPP:"5511999990000"};
execFileSync(process.execPath,["free/build.mjs","--preview"],{env});
const root = "out/preview";
const assets = await readdir(root,{recursive:true});
const server = createServer(async (req,res) => {
  let file = new URL(req.url,"http://localhost").pathname.slice(1) || "index.html";
  if (!extname(file)) file += ".html";
  if (!assets.includes(file)) return res.writeHead(404).end();
  res.setHeader("Content-Type",({".webp":"image/webp",".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript"})[extname(file)] || "text/plain");
  res.end(await readFile(root + "/" + file));
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const url = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
try {
  for (const width of [360,768,1440]) {
    const page = await browser.newPage({viewport:{width,height:900},reducedMotion:"reduce"});
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("response",r=>{if (!r.ok()) errors.push(r.url())});
    await page.goto(url);
    assert.equal(await page.locator("h1").count(),1);
    assert.equal(await page.locator('a[href^="https://wa.me/5511999990000"]').count(),1);
    assert.ok(await page.locator('a[href*="instagram.com/arquitetanayaraleal"]').count());
    if (width < 640) await page.getByText("Menu",{exact:true}).click();
    const check = async () => {
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"overflow "+width);
      await page.evaluate(()=>Promise.all([...document.images].filter(i=>i.hasAttribute("src")).map(i=>i.decode())));
    };
    await check();
    if (process.env.SHOT) await page.screenshot({path:"../home-"+width+".png"});
    await page.locator("#nav").getByText("Projetos").click();
    await page.waitForURL("**/portfolio");
    await check();
    assert.equal(await page.locator(".project").count(),3);
    await page.locator(".project").first().click();
    await page.locator(".zoom").first().click();
    assert.ok(await page.locator("dialog").isVisible());
    await check();
    await page.keyboard.press("Escape");
    assert.ok(!await page.locator("dialog").isVisible());
    await page.locator('article a[href^="/portfolio/"]').click();
    await page.waitForURL("**/portfolio/sobrado");
    assert.deepEqual(errors,[]);
    await page.close();
    console.log("OK",width);
  }
} finally {
  await browser.close();
  server.close();
}
const files = await readdir("out/pages",{recursive:true});
assert.ok(!files.some(name=>/admin|private|\.env|\.sql/.test(name)));
const home = await readFile("out/pages/index.html","utf8");
assert.ok(!home.includes("5511999990000"));
const settings = JSON.parse(await readFile("free/config.json","utf8"));
for (const path of ["privacidade","termos"]) {
  assert.ok(home.includes('href="/'+path+'"'));
  assert.ok(files.includes(path+".html"));
}
if (settings.whatsapp && !process.env.WHATSAPP) assert.ok(home.includes("https://wa.me/"+settings.whatsapp+"?"));
if (process.env.SITE_URL && settings.indexable) {
  assert.ok(home.includes('rel="canonical"'));
  assert.ok((await readFile("out/pages/sitemap.xml","utf8")).includes(process.env.SITE_URL + "/portfolio"));
}
