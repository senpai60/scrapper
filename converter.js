import fs from 'fs';
import oldUrls from './data.json' with { type: 'json' };

const NEW_URL_FILE = 'correct_urls.json';

function convertUrls() {
  console.log(`Starting conversion for ${oldUrls.length} URLs...`);
  const correctUrls = [];

  for (const url of oldUrls) {
    // This smarter regex finds the ID and the descriptive text separately
    const match = url.match(/\/photos\/(\d+)\/pexels-photo-\d+\/(.+?)\.jpeg/);
    
    if (match && match[1] && match[2]) {
      const photoId = match[1]; // e.g., 34207236
      const description = match[2]; // e.g., free-photo-of-cozy-autumn-decor...
      
      // Build the correct webpage URL in the format: description-id
      const newUrl = `https://www.pexels.com/photo/${description}-${photoId}/`;
      correctUrls.push(newUrl);
      console.log(`✅ Converted: ${newUrl}`);
    } else {
      console.log(`🟡 Skipped (not a standard photo link): ${url}`);
    }
  }

  // Save the new, correct URLs to a file
  fs.writeFileSync(NEW_URL_FILE, JSON.stringify(correctUrls, null, 2));
  console.log(`\n🚀 Success! ${correctUrls.length} correct URLs saved to ${NEW_URL_FILE}`);
}

convertUrls();