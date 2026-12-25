import { describe, expect, it } from 'vitest';
import { gateFor } from '../src/systems/install';

const SAFARI = 'AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5';
const AGENTS = {
  chrome: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
  samsung: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36',
  firefox: 'Mozilla/5.0 (Android 14; Mobile; rv:127.0) Gecko/127.0 Firefox/127.0',
  iphone: `Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) ${SAFARI} Mobile/15E148 Safari/604.1`,
  iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.6478.54 Mobile/15E148 Safari/604.1',
  ipad: `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${SAFARI} Safari/605.1.15`,
  windows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
};
const IN_APP = {
  facebookAndroid: 'Mozilla/5.0 (Linux; Android 13; SM-A536E Build/TP1A.220624.014; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/125.0.6422.165 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/466.0.0.55.85;]',
  facebookIphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/466.0.0.41.104;FBBV/606106341;FBDV/iPhone14,5]',
  messengerIphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/MessengerForiOS;FBAV/456.0.0.32.108;FBDV/iPhone13,2]',
  instagram: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 334.0.4.32.98 (iPhone14,5; iOS 17_5; en_US)',
  tiktok: 'Mozilla/5.0 (Linux; Android 12; CPH2205 Build/SP1A.210812.016; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/124.0.6367.179 Mobile Safari/537.36 trill_340503 BytedanceWebview/d8a21c6',
  unknownIphoneApp: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
};

const phone = (agent: string, more = {}) => gateFor({ agent, installed: false, coarse: true, hasPrompt: false, waited: false, ...more });

describe('gateFor', () => {
  it('lets installed games and computers play', () => {
    for (const agent of Object.values({ ...AGENTS, ...IN_APP })) {
      expect(phone(agent, { installed: true })).toBe('none');
      expect(phone(agent, { coarse: false, hasPrompt: true })).toBe('none');
    }
  });
  it('waits for the browser on Android, then explains its menu', () => {
    for (const agent of [AGENTS.chrome, AGENTS.samsung, AGENTS.firefox, AGENTS.windows]) {
      expect(phone(agent)).toBe('wait');
      expect(phone(agent, { waited: true })).toBe('menu');
    }
  });
  it('shows the install button when the browser can ask, also when it comes late', () => {
    expect(phone(AGENTS.chrome, { hasPrompt: true })).toBe('prompt');
    expect(phone(AGENTS.samsung, { hasPrompt: true, waited: true })).toBe('prompt');
  });
  it('explains the steps on iPhone and iPad', () => {
    for (const agent of [AGENTS.iphone, AGENTS.iphoneChrome, AGENTS.ipad]) expect(phone(agent)).toBe('apple');
  });
  it.each(Object.entries(IN_APP))('sends %s to a real browser', (_, agent) => {
    expect(phone(agent)).toBe('in-app');
    expect(phone(agent, { waited: true })).toBe('in-app');
  });
});
