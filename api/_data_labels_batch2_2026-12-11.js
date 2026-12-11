// Serial labels photographed 2026-12-11 11:41 (IMG_4769-4802)
const it = (name, category, pno, serial) => ({ name, category, quantity: 1, location: 'Storage shelf', code: serial, serialNumber: serial, partNumber: pno });
const dc = (s) => it('Skydio X10 Dual Charger', 'Dual Charger', 'DR4ACCCHRG2', s);
const p100 = (s) => it('Skydio X10 100W Power Adapter', 'Power Adapter', 'DR4ACCWAD100NA', s);
const p230 = (s) => it('Skydio X10 230W Power Adapter', 'Power Adapter', 'DR4ACCWAD230NA', s);
const spk = (s) => it('Skydio Speaker for X10', 'Speaker', 'DR4ATTSPK', s);
const spt = (s) => it('Skydio Spotlight for X10', 'Spotlight', 'DR4ATTSPTL', s);
export default [
  dc('S2085470D67H5989'), dc('S2085470D67H8350'), dc('S2085470D67H9518'), dc('S2085470D67H1490'),
  p100('S2057100C64D6525'), p100('S2057100C64R4608'),
  p230('S2092180A67E2361'), p230('S2092180A67H3651'), p230('S2092180A67E4037'),
  spk('A2092650A5AD0212'), spk('A2092650A6650021'), spk('A2092650A5AD0288'), spk('A2092650A5AD0482'), spk('A2092650A5AD0500'),
  spt('A2092640A52Q0076'), spt('A2092640A55G0474'), spt('A2092640A55G0512'), spt('A2092640A55G0366'),
  spt('A2092640A52Q0031'), spt('A2092640A52Q0485'), spt('A2092640A49N0128'), spt('A2092640A55G0122'),
  spt('A2092640A52Q0499'), spt('A2092640A55G0755'), spt('A2092640A55G0332'), spt('A2092640A52Q0051'),
  spt('A2092640A55G0757'),
];
