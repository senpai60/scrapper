import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import fs from 'fs';
import urlsToScrape from './correct_urls.json' with { type: 'json' };

const DATA_FILE_PATH = './Full_ImageData.json';

puppeteer.use(StealthPlugin());

async function scrapePexels() {
  let allData = [];
  try {
    const existingData = fs.readFileSync(DATA_FILE_PATH, 'utf-8');
    if (existingData) { allData = JSON.parse(existingData); }
  } catch (error) { /* File not found, continue with empty array */ }
  console.log(`Loaded ${allData.length} existing items.`);

  const completedUrls = new Set(allData.map(item => item.pageUrl));
  const remainingUrlsToScrape = urlsToScrape.filter(url => !completedUrls.has(url));

  console.log('--- Progress Report ---');
  console.log(`Total URLs: ${urlsToScrape.length}, Completed: ${completedUrls.size}, Remaining: ${remainingUrlsToScrape.length}`);
  console.log('-------------------------');

  if (remainingUrlsToScrape.length === 0) {
    console.log("✅ All URLs scraped. Exiting.");
    return;
  }

  const browser = await puppeteer.launch({ headless: false });
  const page = await browser.newPage();

  for (const url of remainingUrlsToScrape) {
    console.log(`\n--- Scraping page: ${url.substring(0, 70)}... ---`);
    
    try {
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
      
      try {
        const cookieButtonSelector = 'button[data-testid="cookie-banner-accept-all-button"]';
        await page.waitForSelector(cookieButtonSelector, { timeout: 3000 });
        await page.click(cookieButtonSelector);
      } catch (error) { /* Cookie banner not found */ }
      
      const mainPhotoSelector = 'img[class*="PhotoZoom_image__"]';
      await page.waitForSelector(mainPhotoSelector, { timeout: 15000, visible: true });
      
      // ✅ THE FIX: Make the data extraction more robust
      const mediaData = await page.evaluate((selector, currentUrl) => {
        const photoElement = document.querySelector(selector);
        
        // Agar photo element nahi mila, to null return karo
        if (!photoElement) {
          return null; 
        }
        
        const title = photoElement.alt || 'Title not found';
        const tagElements = document.querySelectorAll('a[href*="/search/"]');
        const tags = Array.from(tagElements).map(el => el.innerText);
        const imageUrl = photoElement.src || 'Image URL not found';
        return { pageUrl: currentUrl, title, tags, imageUrl };
      }, mainPhotoSelector, url);

      // ✅ THE FIX: Check karo ki data mila ya nahi
      if (mediaData) {
        allData.push(mediaData);
        console.log(`✅ SUCCESS: New item added - "${mediaData.title.substring(0, 30)}..."`);
        fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(allData, null, 2));
        console.log(`File updated. Total items saved: ${allData.length}`);
      } else {
        console.error(`ERROR: Could not extract data from page ${url}, even though photo selector was found. Skipping.`);
      }

    } catch (error) {
      console.error(`An error occurred on ${url}. Skipping. Error: ${error.message}`);
      continue;
    }
  }

  console.log(`\n--- Scraping Complete ---`);
  await browser.close();
}

scrapePexels();