const {test,expect}=require('@playwright/test');
const routes=[
 ['/tools/creator-hooks/app','creator-hooks-engine.js','creator-hooks-native.js','topic'],
 ['/fr/tools/accroches-de-contenu-pour-createur/app','creator-hooks-engine.js','creator-hooks-native.js','topic'],
 ['/tools/creator-split/app','creator-split-engine.js','creator-split-calculator.js','project'],
 ['/fr/tools/repartition-des-revenus-entre-createurs/app','creator-split-engine.js','creator-split-calculator.js','project'],
 ['/sw/zana/mgawanyo-wa-mapato-ya-watayarishi/','creator-split-engine.js','creator-split-calculator.js','project']
];
for(const [path,engine,controller,field] of routes){
 for(const mode of ['no-js','blocked-engine','blocked-controller','delayed-engine','delayed-controller']){
  test(`${path} prevents native submission during ${mode}`,async({browser,baseURL})=>{
   const context=await browser.newContext({javaScriptEnabled:mode!=='no-js',serviceWorkers:'block'});
   const page=await context.newPage(),attempts=[];let release;
   const gate=new Promise(resolve=>{release=resolve;});
   await context.route('**/*',async(route)=>{
    const url=new URL(route.request().url());
    if(['topic','project','revenue'].some(key=>url.searchParams.has(key))){attempts.push(url.pathname);await route.abort();return;}
    const target=mode.includes('engine')?engine:controller;
    if(url.pathname.endsWith(target)&&mode.startsWith('blocked')){await route.abort();return;}
    if(url.pathname.endsWith(target)&&mode.startsWith('delayed'))await gate;
    await route.continue();
   });
   await page.goto(new URL(path,baseURL).href,{waitUntil:'commit'});
   const input=page.locator(`[name="${field}"]`),button=page.locator('[data-creator-startup] button[type="submit"]');
   await expect(input).toBeDisabled();await expect(button).toBeDisabled();
   await expect(page.locator('[data-creator-startup-status]')).toBeVisible();
   await button.click({timeout:150}).catch(()=>{});await input.press('Enter');
   expect(attempts).toEqual([]);
   if(mode.startsWith('delayed')){
    release();await expect(input).toBeEnabled();await expect(button).toBeEnabled();
    await input.fill('Synthetic local fixture');await input.press('Enter');
    await expect(page.locator('[data-output]')).toBeVisible();expect(attempts).toEqual([]);
   }
   await context.close();
  });
 }
 test(`${path} enables local results and both downloads after startup`,async({page})=>{
  await page.goto(path);await expect(page.locator(`[name="${field}"]`)).toBeEnabled();
  await page.locator(`[name="${field}"]`).fill('Synthetic local fixture');
  await page.locator('[data-creator-startup] button[type="submit"]').click();await expect(page.locator('[data-output]')).toBeVisible();
  for(const kind of ['json','txt']){
   const pending=page.waitForEvent('download');await page.locator(`[data-${kind}]`).click();
   expect((await pending).suggestedFilename()).toMatch(new RegExp('\\.'+kind+'$'));
  }
 });
}
