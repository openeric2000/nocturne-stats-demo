// Online demo only (not part of Nocturne): the page clock is frozen at the time this demo data was taken,
// so "today", "this week" and the reports never run out of data; a link without a page opens on Overview.
// Everything else is the public page as shipped.
globalThis.NocturneStatsPersonal = (() => {
  'use strict';
  if (!location.hash.slice(1)) history.replaceState(null, '', '#p=overview');
  const DEMO_NOW = 1797466532683;   // 2026-12-17 08:15 UTC+8, 30 min after the last play in the demo data
  const RealDate = Date, off = DEMO_NOW - RealDate.now();
  class DemoDate extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(RealDate.now() + off); }
    static now() { return RealDate.now() + off; }
  }
  globalThis.Date = DemoDate;
  return {};
})();
