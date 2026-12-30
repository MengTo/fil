import fs from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
// Reuse PDFKit's packaged IEC sRGB profile. This is a calibrated RGB
// document. Do not mark the file as PDF/X or assume a CMYK press condition.
const pdfkit = createRequire(import.meta.url).resolve('pdfkit');
const profile=fs.readFileSync(path.join(path.dirname(pdfkit),'data/sRGB_IEC61966_2_1.icc'));
if(profile.toString('ascii',16,20)!=='RGB '||profile.toString('ascii',36,40)!=='acsp'
  ||profile.readUInt32BE(0)!==profile.length)throw Error('Invalid sRGB profile');
export function calibrate(pdf,trim=0){
  const rgb=pdf.ref({N:3,Alternate:'DeviceRGB'});
  rgb.end(profile);
  pdf.page.colorSpaces.DefaultRGB=['ICCBased',rgb];
  const {width:w,height:h}=pdf.page;
  pdf.page.dictionary.data.TrimBox=[trim,trim,w-trim,h-trim];
  pdf.page.dictionary.data.BleedBox=[0,0,w,h];
}
