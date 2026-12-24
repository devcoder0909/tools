import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  buildSampleEml,
  buildSampleUnknownDat,
  buildSampleWinmailDat
} from '../src/workers/attachment-samples.ts';

const outDir = resolve('public/samples');
mkdirSync(outDir, { recursive: true });
writeFileSync(resolve(outDir, 'sample-winmail.dat'), buildSampleWinmailDat());
writeFileSync(resolve(outDir, 'sample-message.eml'), buildSampleEml());
writeFileSync(resolve(outDir, 'sample-unknown.dat'), buildSampleUnknownDat());
console.log('Generated public/samples/sample-winmail.dat, sample-message.eml, sample-unknown.dat');
