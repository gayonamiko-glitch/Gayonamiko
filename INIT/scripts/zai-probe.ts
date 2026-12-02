// Minimal ZAI SDK probe — prints ONLY status, never any credential value.
import ZAI from 'z-ai-web-dev-sdk';

async function main() {
  try {
    const zai = await ZAI.create();
    console.log('CONFIG_LOADED: yes (values never printed)');
    try {
      const r = await zai.chat.completions.create({
        messages: [{ role: 'user', content: 'reply with the single word: ALIVE' }],
        max_tokens: 8,
      });
      const c = (r as unknown as { choices?: { message?: { content?: string } }[] }).choices;
      console.log('CHAT: OK ->', JSON.stringify((c?.[0]?.message?.content ?? '').slice(0, 20)));
    } catch (e) {
      console.log('CHAT: FAIL ->', e instanceof Error ? e.message.slice(0, 120) : String(e).slice(0, 120));
    }
    try {
      const s = await (zai as unknown as { functions: { invoke: (n: string, a: object) => Promise<unknown> } }).functions.invoke('web_search', { query: 'Initia INIT token crypto news', num: 1 });
      console.log('SEARCH: OK ->', typeof s === 'string' ? s.slice(0, 60) : JSON.stringify(s).slice(0, 60));
    } catch (e) {
      console.log('SEARCH: FAIL ->', e instanceof Error ? e.message.slice(0, 120) : String(e).slice(0, 120));
    }
  } catch (e) {
    console.log('CONFIG: FAIL ->', e instanceof Error ? e.message.slice(0, 200) : String(e));
  }
}
main();
