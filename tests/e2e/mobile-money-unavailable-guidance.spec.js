const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
for(const [locale,route,button] of [
 ['en','/tools/mobile-money-fees/','Compare checked fee quotes'],
 ['fr','/fr/tools/frais-mobile-money/','Comparer les devis vérifiés'],
 ['sw','/sw/zana/ada-pesa-simu/','Linganisha nukuu za ada ulizokagua']
])test(`${locale}: an uncovered fee leads to a usable manual comparison`,async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto(route);
 await page.locator('#mm-provider').selectOption('airtel-kenya');await page.locator('#mm-action').selectOption('send-other-network');await page.locator('#mm-amount').fill('100');
 await page.locator('#mm-tariff-form button[type="submit"]').click();
 const result=page.locator('#mm-tariff-result');
 await expect(result).not.toContainText('AMOUNT_OUTSIDE_VERIFIED_BANDS');
 await expect(result).toContainText('100 KES');await expect(result).toContainText('101 KES');
 await expect(result.locator('a')).toHaveAttribute('href',/^https:\/\//);
 await result.getByRole('button',{name:button}).click();await expect(page.locator('#mm-a-label')).toBeFocused();
 const observed=new Date(Date.now()-3600000);const local=new Date(observed.getTime()-observed.getTimezoneOffset()*60000).toISOString().slice(0,16);
 for(const [letter,fee] of [['a','5'],['b','10']]){
  for(const [key,value] of Object.entries({label:'Example '+letter,market:'Kenya',currency:'KES',amount:'100',sender:fee,recipient:'0',observed:local}))await page.locator(`#mm-${letter}-${key}`).fill(value);
  await page.locator(`#mm-${letter}-type`).selectOption('send');
 }
 await page.locator('#mm-form button[type="submit"]').click();await expect(page.locator('#mm-primary-value')).toContainText('5 KES');
 const pending=page.waitForEvent('download');await page.locator('#mm-json').click();
 const json=JSON.parse(await fs.readFile(await(await pending).path(),'utf8'));expect(JSON.stringify(json)).toContain('Example a');
 await page.locator('#mm-action').selectOption('send-same-network');await page.locator('#mm-tariff-form button[type="submit"]').click();
 await expect(result.locator('.rm-metric').filter({hasText:locale==='en'?'Fee':locale==='fr'?'Frais':'Ada'}).first()).toContainText('0 KES');
 await page.locator('#mm-provider').selectOption('airtel-tanzania');await page.locator('#mm-action').selectOption('withdraw');await page.locator('#mm-amount').fill('3000');await page.locator('#mm-tariff-form button[type="submit"]').click();
 await expect(result).toContainText('590 TZS');await expect(result).toContainText('2026');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});
