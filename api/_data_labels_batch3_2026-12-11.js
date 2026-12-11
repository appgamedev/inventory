// Serial labels photographed 2026-12-11 11:57 (IMG_4816-4822)
const it = (name, category, pno, serial) => ({ name, category, quantity: 1, location: 'Storage shelf', code: serial, serialNumber: serial, partNumber: pno });
const p100 = (s) => it('Skydio X10 100W Power Adapter', 'Power Adapter', 'DR4ACCWAD100NA', s);
export default [
  p100('S2057100C58Q7750'), p100('S2057100C58Q0947'), p100('S2057100C58Q4743'), p100('S2057100C58Q7703'), p100('S2057100C58Q6325'),
  it('Skydio X10 Dual Charger', 'Dual Charger', 'DR4ACCCHRG2', 'S2085470D6569742'),
];
