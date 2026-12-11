// Propeller serial labels photographed 2026-12-11 11:40 (IMG_4756-4768)
const pr = (serial, notes = '') => ({ name: 'Skydio X10 Propellers', category: 'Propeller', quantity: 1, location: 'Storage shelf', code: serial, serialNumber: serial, partNumber: 'DR4ACCPRP', notes });
export default [
  pr('S2091260B5868194'), pr('S2091260B57F4685'), pr('S2091260B5860025'), pr('S2091260B5869839'),
  pr('S2091260B5863986'), pr('S2091260B5868370'), pr('S2091260B5861844'), pr('S2091260B5412375'),
  pr('S2091260B5865911'), pr('S2091260B5863361'),
  pr('S2091260B5866326', 'Serial barcode faded - type the serial if scanning fails'),
  pr('S2091260B5862142'),
];
