import { parseCsvBytes, serializeCsv } from '../parsers/csv.ts';
import {
  autoMapColumns,
  contactsToTable,
  rowsToContacts
} from '../parsers/mapping.ts';
import {
  LIMITS,
  ParserAbortError,
  type ColumnMapping,
  type ContactRecord,
  type CsvDelimiter,
  type ExportPresetProfile,
  type ParsedTabularFile,
  type VCardVersion,
  type WorkerRequest,
  type WorkerResponse
} from '../parsers/types.ts';
import {
  parseVCardBytes,
  serializeContactsToVCard,
  serializeContactsToZip
} from '../parsers/vcard.ts';

type ContactsWorkerAction =
  | { kind: 'parse-tabular'; fileName: string; buffer: ArrayBuffer; encoding?: string; delimiter?: CsvDelimiter; sheet?: string | number }
  | { kind: 'parse-vcard'; fileName: string; buffer: ArrayBuffer; encoding?: string }
  | { kind: 'export-vcard'; tabular: ParsedTabularFile; mappings: ColumnMapping[]; version: VCardVersion; mode: 'single' | 'zip'; baseName: string }
  | { kind: 'export-table'; contacts: ContactRecord[]; preset: ExportPresetProfile['id']; customColumns?: ExportPresetProfile['columns']; format: 'csv' | 'xlsx'; baseName: string };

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

  const req = payload as ContactsWorkerAction | undefined;
  if (!req) return;

  const controller = new AbortController();
  activeControllers.set(jobId, controller);
  const onProgress = (progress: { phase: string; current: number; total: number }) => {
    post({ jobId, type: 'progress', progress });
  };

  try {
    if (req.kind === 'parse-tabular') {
      const bytes = new Uint8Array(req.buffer);
      const lowerName = req.fileName.toLowerCase();
      const isXlsx = lowerName.endsWith('.xlsx');
      const isXls = lowerName.endsWith('.xls');

      let tabular: ParsedTabularFile;
      if (isXlsx) {
        // Lazy-load XLSX reader chunk only when user opens an .xlsx file.
        const { parseXlsxBytes } = await import('../parsers/xlsx.ts');
        tabular = await parseXlsxBytes(bytes, {
          fileName: req.fileName,
          sheet: req.sheet,
          signal: controller.signal,
          onProgress,
          maxBytes: LIMITS.MAX_CONTACT_FILE_BYTES,
          maxContacts: LIMITS.MAX_CONTACTS
        });
      } else if (isXls) {
        // Lazy-load zero-dependency BIFF8 .xls reader chunk only when user opens an .xls file.
        const { parseXlsBytes } = await import('../parsers/xls.ts');
        tabular = parseXlsBytes(bytes, {
          fileName: req.fileName,
          sheet: req.sheet,
          signal: controller.signal,
          onProgress,
          maxBytes: LIMITS.MAX_CONTACT_FILE_BYTES,
          maxContacts: LIMITS.MAX_CONTACTS
        });
      } else {
        tabular = parseCsvBytes(bytes, {
          fileName: req.fileName,
          encoding: req.encoding || undefined,
          delimiter: req.delimiter || undefined,
          signal: controller.signal,
          onProgress,
          maxBytes: LIMITS.MAX_CONTACT_FILE_BYTES,
          maxContacts: LIMITS.MAX_CONTACTS
        });
      }

      const mappings = autoMapColumns(tabular.headers);
      post({ jobId, type: 'result', data: { kind: 'tabular', tabular, mappings } });
      return;
    }

    if (req.kind === 'parse-vcard') {
      const bytes = new Uint8Array(req.buffer);
      const result = parseVCardBytes(bytes, {
        encoding: req.encoding || undefined,
        signal: controller.signal,
        onProgress,
        maxBytes: LIMITS.MAX_CONTACT_FILE_BYTES,
        maxContacts: LIMITS.MAX_CONTACTS
      });
      post({ jobId, type: 'result', data: { kind: 'vcard', ...result } });
      return;
    }

    if (req.kind === 'export-vcard') {
      const converted = rowsToContacts(req.tabular, req.mappings);
      onProgress({ phase: 'serialize', current: 1, total: 1 });

      if (req.mode === 'zip') {
        const zipBytes = serializeContactsToZip(converted.contacts, req.version);
        const buf = zipBytes.buffer.slice(zipBytes.byteOffset, zipBytes.byteOffset + zipBytes.byteLength) as ArrayBuffer;
        post(
          {
            jobId,
            type: 'result',
            data: {
              kind: 'download',
              buffer: buf,
              mime: 'application/zip',
              fileName: `${req.baseName}-vcards.zip`,
              count: converted.contacts.length,
              duplicateCount: converted.duplicateIndices.length
            }
          },
          [buf]
        );
      } else {
        const vcf = serializeContactsToVCard(converted.contacts, req.version);
        const encoded = new TextEncoder().encode(vcf);
        const buf = encoded.buffer.slice(encoded.byteOffset, encoded.byteOffset + encoded.byteLength) as ArrayBuffer;
        post(
          {
            jobId,
            type: 'result',
            data: {
              kind: 'download',
              buffer: buf,
              mime: 'text/vcard;charset=utf-8',
              fileName: `${req.baseName}.vcf`,
              count: converted.contacts.length,
              duplicateCount: converted.duplicateIndices.length
            }
          },
          [buf]
        );
      }
      return;
    }

    if (req.kind === 'export-table') {
      const cols = req.customColumns && req.customColumns.length > 0 ? req.customColumns : req.preset;
      const table = contactsToTable(req.contacts, cols);
      onProgress({ phase: 'serialize', current: 1, total: 1 });

      if (req.format === 'xlsx') {
        // Lazy-load XLSX writer chunk only when user requests an .xlsx export.
        const { serializeToXlsx } = await import('../parsers/xlsx.ts');
        const xlsx = await serializeToXlsx(table.headers, table.rows, {
          sheetName: 'Contacts',
          phoneColumnIndices: table.phoneColumnIndices
        });
        const buf = xlsx.bytes.buffer.slice(xlsx.bytes.byteOffset, xlsx.bytes.byteOffset + xlsx.bytes.byteLength) as ArrayBuffer;
        post(
          {
            jobId,
            type: 'result',
            data: {
              kind: 'download',
              buffer: buf,
              mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
              fileName: `${req.baseName}.xlsx`,
              count: req.contacts.length,
              neutralizedCount: xlsx.neutralizedCount
            }
          },
          [buf]
        );
      } else {
        const includeBom = req.preset === 'outlook-csv' || req.preset === 'generic';
        const csvOut = serializeCsv(table.headers, table.rows, {
          includeBom,
          phoneColumnIndices: table.phoneColumnIndices
        });
        const encoded = new TextEncoder().encode(csvOut.csv);
        const buf = encoded.buffer.slice(encoded.byteOffset, encoded.byteOffset + encoded.byteLength) as ArrayBuffer;
        post(
          {
            jobId,
            type: 'result',
            data: {
              kind: 'download',
              buffer: buf,
              mime: 'text/csv;charset=utf-8',
              fileName: `${req.baseName}.csv`,
              count: req.contacts.length,
              neutralizedCount: csvOut.neutralizedCount
            }
          },
          [buf]
        );
      }
    }
  } catch (err) {
    if (err instanceof ParserAbortError) {
      post({ jobId, type: 'cancelled' });
    } else {
      post({
        jobId,
        type: 'error',
        error: err instanceof Error ? err.message : 'Unexpected error while processing file.'
      });
    }
  } finally {
    activeControllers.delete(jobId);
  }
});
