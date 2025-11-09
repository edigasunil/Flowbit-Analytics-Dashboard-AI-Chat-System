
import fs from 'fs';
export function readJSONData() {
  try {
    const raw = fs.readFileSync('data/Analytics_Test_Data.json','utf-8');
    return JSON.parse(raw);
  } catch(e) {
    return [];
  }
}
