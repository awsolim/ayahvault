import {test,expect} from '@playwright/test';

test('Ibn Kathir renders original subtitles and limits blue emphasis to verse translations',async({page})=>{
 await page.route('**/api.alquran.cloud/**',route=>route.fulfill({json:{data:{text:'Translation preview.'}}}));
 await page.goto('/mushaf?ayah=2:14');
 await page.getByRole('button',{name:'Select ayah 2:14',exact:true}).press('Enter');
 await page.getByRole('button',{name:'Ayah Information',exact:true}).click();
 await page.getByRole('tab',{name:'Tafsir',exact:true}).click();
 const reading=page.locator('.tafsir-reader');
 await expect(reading.getByRole('heading',{name:"The Hypocrites' Cunning and Deceit",exact:true})).toBeVisible();
 await expect(reading.getByRole('heading',{name:'Human and Jinn Devils',exact:true})).toBeVisible();
 const quotation=reading.locator('.study-verse-translation').filter({hasText:'But when they are alone with their Shayatin'});
 await expect(quotation).toHaveText('(But when they are alone with their Shayatin)');
 await expect(quotation).toHaveCSS('font-weight','700');
 await expect(quotation).toHaveCSS('color','rgb(40, 74, 159)');
 const paragraph=quotation.locator('..');
 await expect(paragraph).toContainText(', meaning, if they are alone with their devils');
 expect(await paragraph.evaluate(el=>getComputedStyle(el).color)).not.toBe('rgb(40, 74, 159)');
 await quotation.scrollIntoViewIfNeeded();
 await page.screenshot({path:'test-results/ibn-kathir-formatting-phone.png'});
});

test('Arabic surah names stay on one line without overflowing on small phones',async({page})=>{
 await page.goto('/');
 await expect(page.locator('.surah-arabic')).toHaveCount(114);
 await page.evaluate(()=>document.fonts.ready);
 for(const width of [320,390,768]){
  await page.setViewportSize({width,height:800});
  const names=await page.locator('.surah-arabic').evaluateAll(elements=>elements.map(element=>{
   const range=document.createRange();range.selectNodeContents(element);
   const lines=new Set(Array.from(range.getClientRects(),r=>Math.round(r.top)));
   const text=range.getBoundingClientRect(),bounds=element.getBoundingClientRect();
   return {name:element.textContent,lines:lines.size,overflow:text.width-bounds.width};
  }));
  expect(names.length).toBe(114);
  for(const item of names){expect(item.lines,item.name||'').toBe(1);expect(item.overflow,item.name||'').toBeLessThan(1);}
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 }
});

test('surah information is a separate reading route with attributed introductions and contents',async({page})=>{
 await page.goto('/');
 await page.getByRole('link',{name:'Surah Overview: Al-Baqarah',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Al-Baqarah',exact:true})).toBeVisible();
 await expect(page.getByLabel('Overview source')).toHaveValue('shade');
 await expect(page.locator('.study-prose')).toContainText('The composition and arrangement');
 await page.screenshot({path:'test-results/surah-overview-phone.png'});
 await page.getByRole('link',{name:'Commentary',exact:true}).click();
 await page.getByLabel('Passage',{exact:true}).selectOption('passage-253');
 await expect(page.locator('.study-section-heading')).toContainText('2:253–257');
 await page.getByRole('button',{name:'Next passage',exact:true}).click();
 await expect(page.locator('.study-section-heading')).toContainText('2:258–260');
 await page.getByRole('button',{name:'Back to reading',exact:true}).click();
 await expect(page).toHaveURL('/');
});

test('ayah tafsir switches sources, preserves passage navigation, and restores the selected mushaf page',async({page})=>{
 await page.route('**/api.alquran.cloud/**',route=>route.fulfill({json:{data:{text:'Translation preview.'}}}));
 await page.goto('/mushaf?ayah=2:255');
 await page.getByRole('button',{name:'Select ayah 2:255',exact:true}).press('Enter');
 await page.getByRole('button',{name:'Ayah Information',exact:true}).click();
 await page.getByRole('tab',{name:'Tafsir',exact:true}).click();
 const select=page.getByLabel('Tafsir source',{exact:true});
 await expect(select).toHaveValue('ibn-kathir');
 await expect(page.locator('.tafsir-reading .study-prose')).toBeVisible();
 await select.selectOption('saadi');
 await expect(page.locator('.tafsir-reading .study-prose')).toHaveAttribute('dir','rtl');
 await select.selectOption('shade');
 await expect(page.locator('.study-selected-ayah summary')).toContainText('2:253–257');
 const reading=page.locator('.tafsir-reader');
 await expect(reading.getByRole('link',{name:'Surah Overview',exact:true})).toHaveCount(0);
 await expect(reading.locator('.study-reference')).toHaveCount(0);
 const label=await reading.locator('.study-source > span').boundingBox();
 const selectBounds=await select.boundingBox();
 expect(Math.abs(label!.y+label!.height/2-selectBounds!.y-selectBounds!.height/2)).toBeLessThan(2);
 const title=page.getByRole('dialog',{name:'Ayah Information'}).getByRole('heading',{name:'Ayah Information'});
 const titleBounds=await title.boundingBox();
 await reading.evaluate(el=>{el.scrollTop=200;});
 expect((await select.boundingBox())!.y+selectBounds!.height).toBeLessThan((await reading.boundingBox())!.y);
 expect(await title.boundingBox()).toEqual(titleBounds);
 await reading.evaluate(el=>{el.scrollTop=0;});
 const readingBox=(await reading.boundingBox())!;
 await reading.tap({position:{x:readingBox.width*.85,y:readingBox.height-24}});
 await expect(page.locator('.study-selected-ayah summary')).toHaveAttribute('title','Show selected ayah 2:256');
 await reading.tap({position:{x:readingBox.width*.15,y:readingBox.height-24}});
 await expect(page.locator('.study-selected-ayah summary')).toHaveAttribute('title','Show selected ayah 2:255');
 await page.screenshot({path:'test-results/ayah-tafsir-phone.png'});
 await page.getByRole('link',{name:'Read in full page',exact:true}).click();
 await expect(page.getByLabel('Passage',{exact:true})).toHaveValue('passage-253');
 const names=page.locator('.study-names');
 const english=await names.locator('h1').boundingBox();
 const arabic=await names.locator('[lang=ar]').boundingBox();
 expect(Math.min(english!.y+english!.height,arabic!.y+arabic!.height)-Math.max(english!.y,arabic!.y)).toBeGreaterThan(10);
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.screenshot({path:'test-results/tafsir-full-page-phone.png'});
 await page.getByRole('button',{name:'Back to reading',exact:true}).click();
 await expect(page.getByLabel('Mushaf page')).toHaveValue('42');
 await expect(page.getByRole('button',{name:'Select ayah 2:255',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Ayah Information',exact:true}).click();
 await page.getByRole('tab',{name:'Tafsir',exact:true}).click();
 await expect(select).toHaveValue('shade');
});

test('missing entries, failed requests, and scanned chapters never display substituted commentary',async({page})=>{
 let fail=true;
 await page.route('**/study/ibn-kathir/2.json*',async route=>{if(fail)await route.fulfill({status:503,body:'Unavailable'});else await route.continue();});
 await page.goto('/surah/2/study?source=ibn-kathir');
 await expect(page.getByRole('button',{name:'Couldn’t load this source. Retry'})).toBeVisible();
 fail=false;
 await page.getByRole('button',{name:'Couldn’t load this source. Retry'}).click();
 await expect(page.locator('.study-prose')).toBeVisible();
 await page.goto('/mushaf?ayah=26:1');
 await page.getByRole('button',{name:'Select ayah 26:1',exact:true}).press('Enter');
 await page.getByRole('button',{name:'Ayah Information',exact:true}).click();
 await page.getByRole('tab',{name:'Tafsir',exact:true}).click();
 await page.getByLabel('Tafsir source',{exact:true}).selectOption('saadi');
 await expect(page.locator('.study-empty')).toContainText('no mapped commentary for 26:1');
 await page.goto('/surah/40/study?source=shade');
 await expect(page.getByRole('link',{name:'Open original PDF',exact:true})).toHaveAttribute('href',/surah-040_ghafir\.pdf$/);
 await expect(page.locator('.study-prose')).toHaveCount(0);
 await page.goto('/surah/115/overview');
 await expect(page.getByRole('heading',{name:'Surah not found'})).toBeVisible();
});

test('overview round trips keep a MemoBuddy practice session and its reveals',async({page})=>{
 await page.goto('/memobuddy');
 await page.getByRole('button',{name:'By Surah',exact:true}).click();
 await page.getByRole('spinbutton',{name:'Surah number',exact:true}).fill('1');
 await page.getByRole('button',{name:'Go',exact:true}).click();
 await page.getByLabel('Mushaf Visibility',{exact:true}).selectOption('others');
 const reference=await page.locator('.verse-reference').textContent();
 await page.getByRole('link',{name:'Open in Mushaf',exact:true}).click();
 const frame=await page.locator('.reader-frame').boundingBox();
 await page.getByRole('link',{name:'Surah Overview: Al-Fatihah',exact:true}).click();
 await expect(page.getByLabel('Overview source')).toBeVisible();
 await page.getByRole('button',{name:'Back to reading',exact:true}).click();
 await expect(page.getByRole('region',{name:'In-mushaf MemoBuddy'})).toBeVisible();
 await expect(page.locator('.memo-practice-visibility')).toHaveAttribute('data-visibility','others');
 expect(await page.locator('.reader-frame').boundingBox()).toEqual(frame);
 await page.getByRole('link',{name:'Back to MemoBuddy',exact:true}).click();
 await expect(page.locator('.verse-reference')).toHaveText(reference!);
});
