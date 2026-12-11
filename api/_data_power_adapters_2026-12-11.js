// Power Adapter serial labels photographed 2026-12-11 11:40 (IMG_4748-4755)
const pa = (serial, pno, w) => ({ name: `Skydio X10 ${w} Power Adapter`, category: 'Power Adapter', quantity: 1, location: 'Storage shelf', code: serial, serialNumber: serial, partNumber: pno });
export default [
  pa('S2057100C64D0898', 'DR4ACCWAD100NA', '100W'),
  pa('S2057100C64D5258', 'DR4ACCWAD100NA', '100W'),
  pa('S2057100C65I8938', 'DR4ACCWAD100NA', '100W'),
  pa('S2057100C64R4276', 'DR4ACCWAD100NA', '100W'),
  pa('S2057100C64D7063', 'DR4ACCWAD100NA', '100W'),
  pa('S2057100C64R8364', 'DR4ACCWAD100NA', '100W'),
  pa('S2092180A67H7406', 'DR4ACCWAD230NA', '230W'),
];
