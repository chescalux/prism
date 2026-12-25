// node examples/example.mjs
import { tool } from '../src/tool.js';

const result = tool.run(tool.sample); // the fictional figures shown on the page
console.log(result.headline);
for (const row of result.rows) console.log(row.label.padEnd(38), row.values.map(v => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)).join('   '));
