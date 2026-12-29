import { runEngineTests, runBotSimulations, runSkillTests, runShopTests, runDailyTests, summary } from './engine.test.js';

runEngineTests();
runSkillTests();
runShopTests();
runDailyTests();
runBotSimulations(Number(process.env.SIMS || 150));
const s = summary();
for (const r of s.results) console.log(r);
console.log(`\n통과 ${s.passed} / 실패 ${s.failed}`);
if (s.failed > 0) process.exit(1);
