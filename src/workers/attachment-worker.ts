import { inspectDatBytes } from '../parsers/dat.ts';
import { parseEmlBytes } from '../parsers/eml.ts';
import { createZipFromAttachments, parseTnefBytes } from '../parsers/tnef.ts';
import {
  LIMITS,
  ParserAbortError,
  type SafeAttachment,
  type WorkerRequest,
  type WorkerResponse
} from '../parsers/types.ts';

type AttachmentWorkerAction =
  | { kind: 'parse-tnef'; fileName: string; buffer: ArrayBuffer }
  | { kind: 'parse-eml'; fileName: string; buffer: ArrayBuffer }
  | { kind: 'inspect-dat'; fileName: string; buffer: ArrayBuffer }
  | { kind: 'load-sample'; mode: 'winmail-dat-opener' | 'eml-viewer' | 'dat-file-opener' }
  | { kind: 'zip-attachments'; attachments: SafeAttachment[]; zipName: string };

const activeControllers = new Map<string, AbortController>();

function post(msg: WorkerResponse, transfer: Transferable[] = []): void {
  (self as unknown as Worker).postMessage(msg, transfer);
}

self.addEventListener('message', async (event: MessageEvent<WorkerRequest>) => {
  const { jobId, action, payload } = event.data;

  if (action === 'cancel') {
    const controller = activeControllers.get(jobId);
    controller?.abort();
    activeControllers.delete(jobId);
    return;
  }

  const req = payload as AttachmentWorkerAction | undefined;
  if (!req) return;

  const controller = new AbortController();
  activeControllers.set(jobId, controller);

  try {
    if (req.kind === 'load-sample') {
      const samples = await import('./attachment-samples.ts');
      if (req.mode === 'winmail-dat-opener') {
        const bytes = samples.buildSampleWinmailDat();
        const tnef = parseTnefBytes(bytes, { signal: controller.signal, maxBytes: LIMITS.MAX_ATTACHMENT_FILE_BYTES });
        post({ jobId, type: 'result', data: { kind: 'tnef', fileName: 'sample-winmail.dat', byteLength: bytes.byteLength, tnef } });
        return;
      }
      if (req.mode === 'eml-viewer') {
        const bytes = samples.buildSampleEml();
        const eml = parseEmlBytes(bytes, { fileName: 'sample-message.eml', signal: controller.signal, maxBytes: LIMITS.MAX_ATTACHMENT_FILE_BYTES });
        post({ jobId, type: 'result', data: { kind: 'eml', fileName: 'sample-message.eml', byteLength: bytes.byteLength, eml } });
        return;
      }
      const bytes = samples.buildSampleWinmailDat();
      const dat = inspectDatBytes(bytes, { fileName: 'ATT0001.dat', signal: controller.signal, maxBytes: LIMITS.MAX_ATTACHMENT_FILE_BYTES });
      post({ jobId, type: 'result', data: { kind: 'dat', fileName: 'ATT0001.dat', byteLength: bytes.byteLength, dat } });
      return;
    }

    if (req.kind === 'parse-tnef') {
      const bytes = new Uint8Array(req.buffer);
      const tnef = parseTnefBytes(bytes, { signal: controller.signal, maxBytes: LIMITS.MAX_ATTACHMENT_FILE_BYTES });
      post({ jobId, type: 'result', data: { kind: 'tnef', fileName: req.fileName, byteLength: bytes.byteLength, tnef } });
      return;
    }

    if (req.kind === 'parse-eml') {
      const bytes = new Uint8Array(req.buffer);
      const eml = parseEmlBytes(bytes, { fileName: req.fileName, signal: controller.signal, maxBytes: LIMITS.MAX_ATTACHMENT_FILE_BYTES });
      post({ jobId, type: 'result', data: { kind: 'eml', fileName: req.fileName, byteLength: bytes.byteLength, eml } });
      return;
    }

    if (req.kind === 'inspect-dat') {
      const bytes = new Uint8Array(req.buffer);
      const dat = inspectDatBytes(bytes, { fileName: req.fileName, signal: controller.signal, maxBytes: LIMITS.MAX_ATTACHMENT_FILE_BYTES });
      post({ jobId, type: 'result', data: { kind: 'dat', fileName: req.fileName, byteLength: bytes.byteLength, dat } });
      return;
    }

    if (req.kind === 'zip-attachments') {
      const zipBytes = createZipFromAttachments(req.attachments);
      const buf = zipBytes.buffer.slice(zipBytes.byteOffset, zipBytes.byteOffset + zipBytes.byteLength) as ArrayBuffer;
      post(
        {
          jobId,
          type: 'result',
          data: {
            kind: 'download',
            buffer: buf,
            mime: 'application/zip',
            fileName: req.zipName,
            count: req.attachments.length
          }
        },
        [buf]
      );
    }
  } catch (err) {
    if (err instanceof ParserAbortError) {
      post({ jobId, type: 'cancelled' });
    } else {
      post({
        jobId,
        type: 'error',
        error: err instanceof Error ? err.message : 'Unexpected error while reading file.'
      });
    }
  } finally {
    activeControllers.delete(jobId);
  }
});
