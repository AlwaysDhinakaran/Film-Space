import JSZip from 'jszip';
import {
  LOOKBOOK_SECTION_SPECS,
  type Project,
  type ProjectLookbook,
  type LookbookDepartmentSectionId,
} from './studioLogic';
import {
  formatPageEighths,
  formatShootMinutes,
  type BreakdownSceneSheet,
  type ProjectBreakdownDocument,
} from './breakdownLogic';

/**
 * Escapes XML special characters and removes illegal XML 1.0 control characters
 * while preserving full UTF-8 Unicode (including Tamil, Devanagari, CJK, emoji, etc.).
 */
export function escapeXml(val: string | number | undefined | null): string {
  return String(val ?? '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Ensures CSV files begin with a UTF-8 BOM (\uFEFF) so Microsoft Excel
 * automatically detects UTF-8 and renders Tamil & non-ASCII characters accurately.
 */
export function withUtf8Bom(text: string): string {
  if (!text) return '\uFEFF';
  return text.startsWith('\uFEFF') ? text : `\uFEFF${text}`;
}

/**
 * Converts a 1-based column index to Excel column letters (1 -> A, 27 -> AA).
 */
function colIndexToLetter(colNum: number): string {
  let n = colNum;
  let result = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result || 'A';
}

/**
 * Triggers a clean browser download for binary OOXML payloads (.xlsx, .docx, .pptx).
 */
export function triggerBinaryDownload(
  bytes: Uint8Array,
  fileName: string,
  mimeType: string
): void {
  const blob = new Blob([bytes as BlobPart], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Generic pure-TS UTF-8 OpenXML .xlsx workbook generator via JSZip.
 * Supports Tamil and all Unicode scripts natively using UTF-8 inlineStr XML cells.
 */
export async function buildUtf8XlsxWorkbook(params: {
  sheetName: string;
  headers: string[];
  rows: string[][];
  colWidths?: number[];
}): Promise<Uint8Array> {
  const safeSheetName =
    (params.sheetName || 'Sheet1')
      .replace(/[\\/?*[\]:]/g, ' ')
      .trim()
      .slice(0, 31) || 'Sheet1';

  const allRows: string[][] = [params.headers, ...params.rows];
  const totalCols = Math.max(1, params.headers.length);
  const totalRows = Math.max(1, allRows.length);
  const lastCol = colIndexToLetter(totalCols);

  const widths = params.headers.map((_, idx) => params.colWidths?.[idx] ?? 20);
  const colsXml = widths
    .map((w, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`)
    .join('');

  const sheetRowsXml = allRows
    .map((cells, rIdx) => {
      const rowNum = rIdx + 1;
      const styleIdx = rIdx === 0 ? 1 : 2;
      const rowHeight = rIdx === 0 ? ' ht="24" customHeight="1"' : '';
      const cellsXml = cells
        .map((cell, cIdx) => {
          const ref = `${colIndexToLetter(cIdx + 1)}${rowNum}`;
          return `<c r="${ref}" t="inlineStr" s="${styleIdx}"><is><t xml:space="preserve">${escapeXml(
            cell
          )}</t></is></c>`;
        })
        .join('');
      return `<row r="${rowNum}"${rowHeight}>${cellsXml}</row>`;
    })
    .join('');

  const worksheetXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<dimension ref="A1:${lastCol}${totalRows}"/>` +
    `<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` +
    `<sheetFormatPr defaultRowHeight="19"/>` +
    `<cols>${colsXml}</cols>` +
    `<sheetData>${sheetRowsXml}</sheetData>` +
    `<autoFilter ref="A1:${lastCol}${totalRows}"/>` +
    `</worksheet>`;

  const stylesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<fonts count="2">` +
    `<font><sz val="11"/><name val="Nirmala UI"/></font>` +
    `<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Nirmala UI"/></font>` +
    `</fonts>` +
    `<fills count="3">` +
    `<fill><patternFill patternType="none"/></fill>` +
    `<fill><patternFill patternType="gray125"/></fill>` +
    `<fill><patternFill patternType="solid"><fgColor rgb="FF172B4D"/><bgColor indexed="64"/></patternFill></fill>` +
    `</fills>` +
    `<borders count="2">` +
    `<border><left/><right/><top/><bottom/><diagonal/></border>` +
    `<border>` +
    `<left style="thin"><color rgb="FFD0D7DE"/></left>` +
    `<right style="thin"><color rgb="FFD0D7DE"/></right>` +
    `<top style="thin"><color rgb="FFD0D7DE"/></top>` +
    `<bottom style="thin"><color rgb="FFD0D7DE"/></bottom>` +
    `<diagonal/>` +
    `</border>` +
    `</borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
    `<cellXfs count="3">` +
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>` +
    `<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>` +
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>` +
    `</cellXfs>` +
    `</styleSheet>`;

  const workbookXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<sheets><sheet name="${escapeXml(safeSheetName)}" sheetId="1" r:id="rId1"/></sheets>` +
    `</workbook>`;

  const workbookRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
    `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
    `</Relationships>`;

  const rootRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
    `</Relationships>`;

  const contentTypesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
    `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
    `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
    `</Types>`;

  const zip = new JSZip();
  zip.file('[Content_Types].xml', contentTypesXml);
  zip.file('_rels/.rels', rootRelsXml);
  zip.file('xl/workbook.xml', workbookXml);
  zip.file('xl/_rels/workbook.xml.rels', workbookRelsXml);
  zip.file('xl/styles.xml', stylesXml);
  zip.file('xl/worksheets/sheet1.xml', worksheetXml);

  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

/**
 * Builds a genuine UTF-8 .xlsx Stripboard Shooting Schedule with full Tamil Unicode support.
 */
export async function buildStripboardXlsxBytes(
  doc: ProjectBreakdownDocument,
  project: Project
): Promise<Uint8Array> {
  const sceneMap = new Map(doc.scenes.map((s) => [s.id, s]));
  const headers = [
    'Shoot Day',
    'Shoot Date',
    'Scene #',
    'INT / EXT',
    'Set / Location',
    'Day / Night',
    'Page 8ths',
    'Est. Time',
    'Cast',
    'Props & Elements',
    'Synopsis',
    'Schedule Notes',
  ];

  const rows: string[][] = [];

  const pushSceneRow = (dayLabel: string, shootDate: string, sc: BreakdownSceneSheet) => {
    const castList = sc.elements
      .filter((e) => e.category === 'cast')
      .map((e) => (e.castId ? `#${e.castId} ${e.name}` : e.name))
      .join(', ');
    const propsAndOther = sc.elements
      .filter((e) => e.category !== 'cast')
      .map((e) => e.name)
      .join(', ');

    rows.push([
      dayLabel,
      shootDate,
      `Sc ${sc.sceneNumber}`,
      sc.intExt,
      sc.location || sc.heading,
      sc.timeOfDay,
      formatPageEighths(sc.pageEighths),
      formatShootMinutes(sc.estShootMinutes),
      castList || '—',
      propsAndOther || '—',
      sc.synopsis || '',
      sc.scheduleNotes || '',
    ]);
  };

  for (const day of doc.shootDays) {
    if (day.sceneIds.length === 0) {
      rows.push([
        day.label,
        day.shootDate || '',
        '—',
        '—',
        day.locationHeader || 'No scenes scheduled',
        '—',
        '0/8',
        '0m',
        '—',
        '—',
        day.notes || '',
        '',
      ]);
      continue;
    }
    for (const sid of day.sceneIds) {
      const sc = sceneMap.get(sid);
      if (!sc) continue;
      pushSceneRow(day.label, day.shootDate || '', sc);
    }
  }

  for (const sid of doc.unscheduledSceneIds || []) {
    const sc = sceneMap.get(sid);
    if (!sc) continue;
    pushSceneRow('Unscheduled (Boneyard)', '', sc);
  }

  return buildUtf8XlsxWorkbook({
    sheetName: `${project.name || 'Stripboard'} Schedule`,
    headers,
    rows,
    colWidths: [20, 14, 11, 11, 28, 12, 12, 12, 26, 30, 34, 24],
  });
}

/**
 * Helper to create a WordprocessingML paragraph with Tamil + Latin Unicode font support.
 */
function buildDocxParagraph(
  text: string,
  opts?: {
    bold?: boolean;
    italic?: boolean;
    strike?: boolean;
    align?: 'left' | 'center' | 'right';
    fontSizeHalfPt?: number;
    colorHex?: string;
    indentLeftTwips?: number;
    indentRightTwips?: number;
    spaceBeforeTwips?: number;
    spaceAfterTwips?: number;
    bottomBorder?: boolean;
    fontName?: string;
  }
): string {
  const font = opts?.fontName || 'Courier New';
  const sz = opts?.fontSizeHalfPt ?? 24; // 12pt default
  const alignXml = opts?.align ? `<w:jc w:val="${opts.align}"/>` : '';
  const indXml =
    opts?.indentLeftTwips || opts?.indentRightTwips
      ? `<w:ind${opts.indentLeftTwips ? ` w:left="${opts.indentLeftTwips}"` : ''}${
          opts.indentRightTwips ? ` w:right="${opts.indentRightTwips}"` : ''
        }/>`
      : '';
  const spacingXml = `<w:spacing w:before="${opts?.spaceBeforeTwips ?? 0}" w:after="${
    opts?.spaceAfterTwips ?? 100
  }" w:line="276" w:lineRule="auto"/>`;
  const borderXml = opts?.bottomBorder
    ? `<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="3" w:color="CBD5E1"/></w:pBdr>`
    : '';

  const rPrParts = [
    `<w:rFonts w:ascii="${escapeXml(font)}" w:hAnsi="${escapeXml(
      font
    )}" w:cs="Nirmala UI" w:eastAsia="Nirmala UI"/>`,
    `<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>`,
  ];
  if (opts?.bold) rPrParts.push('<w:b/><w:bCs/>');
  if (opts?.italic) rPrParts.push('<w:i/><w:iCs/>');
  if (opts?.strike) rPrParts.push('<w:strike/>');
  if (opts?.colorHex) rPrParts.push(`<w:color w:val="${opts.colorHex}"/>`);

  const lines = String(text ?? '').split(/\r?\n/);
  const runsXml = lines
    .map(
      (part, idx) =>
        `${idx > 0 ? '<w:r><w:br/></w:r>' : ''}<w:r><w:rPr>${rPrParts.join(
          ''
        )}</w:rPr><w:t xml:space="preserve">${escapeXml(part)}</w:t></w:r>`
    )
    .join('');

  return `<w:p><w:pPr>${alignXml}${indXml}${spacingXml}${borderXml}</w:pPr>${runsXml}</w:p>`;
}

/**
 * Builds a genuine OpenXML .docx Word document for Breakdown Sides
 * with optional Cover Sheet, Pocket-Size page geometry, and full Tamil Unicode support.
 */
export async function buildSidesDocxBytes(
  doc: ProjectBreakdownDocument,
  project: Project,
  options: {
    title: string;
    subtitle?: string;
    sceneIds: string[];
    includeCoverSheet?: boolean;
    halfPageFormat?: boolean;
  }
): Promise<Uint8Array> {
  const sceneMap = new Map(doc.scenes.map((s) => [s.id, s]));
  const selectedScenes = options.sceneIds
    .map((id) => sceneMap.get(id))
    .filter((s): s is BreakdownSceneSheet => Boolean(s));

  const totalEighths = selectedScenes.reduce((sum, s) => sum + s.pageEighths, 0);
  const castNeeded = Array.from(
    new Set(
      selectedScenes.flatMap((s) =>
        s.elements.filter((e) => e.category === 'cast').map((e) => e.name)
      )
    )
  );

  const bodyParts: string[] = [];
  const baseFontHalfPt = options.halfPageFormat ? 20 : 24;

  if (options.includeCoverSheet) {
    bodyParts.push(
      buildDocxParagraph('PRODUCTION SIDES COVER SHEET', {
        bold: true,
        fontSizeHalfPt: 20,
        colorHex: '0052CC',
        spaceAfterTwips: 80,
        fontName: 'Calibri',
      })
    );
    bodyParts.push(
      buildDocxParagraph(project.name || 'Untitled Project', {
        bold: true,
        fontSizeHalfPt: 36,
        colorHex: '172B4D',
        spaceAfterTwips: 60,
        fontName: 'Calibri',
      })
    );
    bodyParts.push(
      buildDocxParagraph(options.title, {
        bold: true,
        fontSizeHalfPt: 26,
        colorHex: '172B4D',
        spaceAfterTwips: 40,
        fontName: 'Calibri',
      })
    );
    if (options.subtitle) {
      bodyParts.push(
        buildDocxParagraph(options.subtitle, {
          fontSizeHalfPt: 20,
          colorHex: '5E6C84',
          spaceAfterTwips: 140,
          fontName: 'Calibri',
        })
      );
    }
    bodyParts.push(
      buildDocxParagraph(
        `Scenes: ${selectedScenes.length}   |   Total Pages: ${formatPageEighths(
          totalEighths
        )}   |   Cast: ${castNeeded.join(', ') || 'None tagged'}`,
        {
          bold: true,
          fontSizeHalfPt: 20,
          colorHex: '42526E',
          spaceAfterTwips: 180,
          bottomBorder: true,
          fontName: 'Calibri',
        }
      )
    );

    // Scene table
    const tableRows = [
      `<w:tr>${['Scene', 'Heading', 'Pages']
        .map(
          (h) =>
            `<w:tc><w:tcPr><w:shd w:val="clear" w:color="auto" w:fill="F4F5F7"/></w:tcPr>${buildDocxParagraph(
              h,
              { bold: true, fontSizeHalfPt: 20, spaceAfterTwips: 40, fontName: 'Calibri' }
            )}</w:tc>`
        )
        .join('')}</w:tr>`,
      ...selectedScenes.map(
        (sc) =>
          `<w:tr>` +
          `<w:tc>${buildDocxParagraph(`Sc ${sc.sceneNumber}`, {
            bold: true,
            fontSizeHalfPt: 20,
            spaceAfterTwips: 40,
            fontName: 'Calibri',
          })}</w:tc>` +
          `<w:tc>${buildDocxParagraph(sc.heading, {
            fontSizeHalfPt: 20,
            spaceAfterTwips: 40,
            fontName: 'Calibri',
          })}</w:tc>` +
          `<w:tc>${buildDocxParagraph(formatPageEighths(sc.pageEighths), {
            fontSizeHalfPt: 20,
            spaceAfterTwips: 40,
            fontName: 'Calibri',
          })}</w:tc>` +
          `</w:tr>`
      ),
    ].join('');

    bodyParts.push(
      `<w:tbl>` +
        `<w:tblPr>` +
        `<w:tblW w:w="5000" w:type="pct"/>` +
        `<w:tblBorders>` +
        `<w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>` +
        `<w:left w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>` +
        `<w:bottom w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>` +
        `<w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>` +
        `<w:insideH w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>` +
        `<w:insideV w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>` +
        `</w:tblBorders>` +
        `</w:tblPr>` +
        `${tableRows}` +
        `</w:tbl>`
    );

    bodyParts.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
  }

  if (selectedScenes.length === 0) {
    bodyParts.push(
      buildDocxParagraph('No scenes selected for sides.', {
        italic: true,
        fontSizeHalfPt: baseFontHalfPt,
        colorHex: '5E6C84',
      })
    );
  } else {
    for (const sc of selectedScenes) {
      const strike = Boolean(sc.omitted);
      const lines = sc.lines && sc.lines.length > 0 ? sc.lines : [{ id: 1, type: 'scene' as const, text: sc.heading }];
      for (const line of lines) {
        const txt = line.text || '';
        if (line.type === 'scene') {
          bodyParts.push(
            buildDocxParagraph(`${sc.sceneNumber}. ${txt.toUpperCase()}`, {
              bold: true,
              strike,
              fontSizeHalfPt: baseFontHalfPt,
              spaceBeforeTwips: 240,
              spaceAfterTwips: 120,
              bottomBorder: true,
            })
          );
        } else if (line.type === 'character') {
          bodyParts.push(
            buildDocxParagraph(txt.toUpperCase(), {
              bold: true,
              strike,
              align: 'center',
              fontSizeHalfPt: baseFontHalfPt,
              spaceBeforeTwips: 160,
              spaceAfterTwips: 40,
            })
          );
        } else if (line.type === 'parenthetical') {
          bodyParts.push(
            buildDocxParagraph(txt, {
              italic: true,
              strike,
              align: 'center',
              fontSizeHalfPt: baseFontHalfPt,
              spaceAfterTwips: 40,
            })
          );
        } else if (line.type === 'dialogue') {
          bodyParts.push(
            buildDocxParagraph(txt, {
              strike,
              fontSizeHalfPt: baseFontHalfPt,
              indentLeftTwips: options.halfPageFormat ? 720 : 1440,
              indentRightTwips: options.halfPageFormat ? 720 : 1440,
              spaceAfterTwips: 100,
            })
          );
        } else if (line.type === 'transition') {
          bodyParts.push(
            buildDocxParagraph(txt.toUpperCase(), {
              bold: true,
              strike,
              align: 'right',
              fontSizeHalfPt: baseFontHalfPt,
              spaceBeforeTwips: 120,
              spaceAfterTwips: 120,
            })
          );
        } else {
          bodyParts.push(
            buildDocxParagraph(txt, {
              strike,
              fontSizeHalfPt: baseFontHalfPt,
              spaceAfterTwips: 120,
            })
          );
        }
      }
    }
  }

  // Page size: Pocket half-page (5.5" x 8.5") vs US Letter (8.5" x 11")
  const pgW = options.halfPageFormat ? 7920 : 12240;
  const pgH = options.halfPageFormat ? 12240 : 15840;
  const pgMar = options.halfPageFormat ? 720 : 1440;

  const documentXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
    `<w:body>` +
    `${bodyParts.join('')}` +
    `<w:sectPr>` +
    `<w:pgSz w:w="${pgW}" w:h="${pgH}"/>` +
    `<w:pgMar w:top="${pgMar}" w:right="${pgMar}" w:bottom="${pgMar}" w:left="${pgMar}" w:header="720" w:footer="720" w:gutter="0"/>` +
    `</w:sectPr>` +
    `</w:body>` +
    `</w:document>`;

  const contentTypesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>` +
    `</Types>`;

  const rootRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>` +
    `</Relationships>`;

  const zip = new JSZip();
  zip.file('[Content_Types].xml', contentTypesXml);
  zip.file('_rels/.rels', rootRelsXml);
  zip.file('word/document.xml', documentXml);

  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

function normalizeHex6(hex: string | undefined | null, fallback = '0052CC'): string {
  const cleaned = String(hex || '')
    .trim()
    .replace(/^#/, '')
    .toUpperCase();
  if (/^[0-9A-F]{6}$/.test(cleaned)) return cleaned;
  if (/^[0-9A-F]{3}$/.test(cleaned)) {
    return cleaned
      .split('')
      .map((c) => c + c)
      .join('');
  }
  return fallback;
}

function decodeBase64ToUint8Array(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function parseDataUrlImage(
  url: string | undefined | null
): { ext: 'png' | 'jpg'; bytes: Uint8Array } | null {
  if (!url) return null;
  const m = url.match(/^data:image\/(png|jpeg|jpg);base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!m) return null;
  try {
    const ext = m[1].toLowerCase() === 'png' ? 'png' : 'jpg';
    const bytes = decodeBase64ToUint8Array(m[2].replace(/\s+/g, ''));
    return bytes.length > 0 ? { ext, bytes } : null;
  } catch {
    return null;
  }
}

function buildPptTextBox(params: {
  id: number;
  name: string;
  x: number;
  y: number;
  cx: number;
  cy: number;
  text: string;
  fontSizePt: number;
  colorHex: string;
  bold?: boolean;
  italic?: boolean;
  align?: 'l' | 'ctr' | 'r';
  fillHex?: string;
}): string {
  const sz = Math.round(params.fontSizePt * 100);
  const fillXml = params.fillHex
    ? `<a:solidFill><a:srgbClr val="${normalizeHex6(params.fillHex)}"/></a:solidFill>`
    : '<a:noFill/>';
  const paragraphs = String(params.text || '')
    .split(/\r?\n/)
    .map(
      (line) =>
        `<a:p>` +
        `<a:pPr algn="${params.align || 'l'}"/>` +
        `<a:r>` +
        `<a:rPr lang="en-US" sz="${sz}"${params.bold ? ' b="1"' : ''}${
          params.italic ? ' i="1"' : ''
        } dirty="0">` +
        `<a:solidFill><a:srgbClr val="${normalizeHex6(params.colorHex)}"/></a:solidFill>` +
        `<a:latin typeface="Calibri"/><a:cs typeface="Nirmala UI"/>` +
        `</a:rPr>` +
        `<a:t>${escapeXml(line)}</a:t>` +
        `</a:r>` +
        `</a:p>`
    )
    .join('');

  return (
    `<p:sp>` +
    `<p:nvSpPr>` +
    `<p:cNvPr id="${params.id}" name="${escapeXml(params.name)}"/>` +
    `<p:cNvSpPr txBox="1"/>` +
    `<p:nvPr/>` +
    `</p:nvSpPr>` +
    `<p:spPr>` +
    `<a:xfrm><a:off x="${params.x}" y="${params.y}"/><a:ext cx="${params.cx}" cy="${params.cy}"/></a:xfrm>` +
    `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>` +
    `${fillXml}` +
    `<a:ln><a:noFill/></a:ln>` +
    `</p:spPr>` +
    `<p:txBody>` +
    `<a:bodyPr wrap="square" lIns="91440" tIns="45720" rIns="91440" bIns="45720" anchor="t"/>` +
    `<a:lstStyle/>` +
    `${paragraphs}` +
    `</p:txBody>` +
    `</p:sp>`
  );
}

function buildPptRectShape(params: {
  id: number;
  name: string;
  x: number;
  y: number;
  cx: number;
  cy: number;
  fillHex: string;
  borderHex?: string;
}): string {
  const lnXml = params.borderHex
    ? `<a:ln w="12700"><a:solidFill><a:srgbClr val="${normalizeHex6(
        params.borderHex
      )}"/></a:solidFill></a:ln>`
    : '<a:ln><a:noFill/></a:ln>';
  return (
    `<p:sp>` +
    `<p:nvSpPr>` +
    `<p:cNvPr id="${params.id}" name="${escapeXml(params.name)}"/>` +
    `<p:cNvSpPr/>` +
    `<p:nvPr/>` +
    `</p:nvSpPr>` +
    `<p:spPr>` +
    `<a:xfrm><a:off x="${params.x}" y="${params.y}"/><a:ext cx="${params.cx}" cy="${params.cy}"/></a:xfrm>` +
    `<a:prstGeom prst="roundRect"><a:avLst/></a:prstGeom>` +
    `<a:solidFill><a:srgbClr val="${normalizeHex6(params.fillHex)}"/></a:solidFill>` +
    `${lnXml}` +
    `</p:spPr>` +
    `<p:txBody><a:bodyPr/><a:lstStyle/><a:p/></p:txBody>` +
    `</p:sp>`
  );
}

function buildPptImageShape(params: {
  id: number;
  name: string;
  rId: string;
  x: number;
  y: number;
  cx: number;
  cy: number;
}): string {
  return (
    `<p:pic>` +
    `<p:nvPicPr>` +
    `<p:cNvPr id="${params.id}" name="${escapeXml(params.name)}"/>` +
    `<p:cNvPicPr><a:picLocks noChangeAspect="0"/></p:cNvPicPr>` +
    `<p:nvPr/>` +
    `</p:nvPicPr>` +
    `<p:blipFill>` +
    `<a:blip r:embed="${params.rId}"/>` +
    `<a:stretch><a:fillRect/></a:stretch>` +
    `</p:blipFill>` +
    `<p:spPr>` +
    `<a:xfrm><a:off x="${params.x}" y="${params.y}"/><a:ext cx="${params.cx}" cy="${params.cy}"/></a:xfrm>` +
    `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>` +
    `</p:spPr>` +
    `</p:pic>`
  );
}

function wrapSlideXml(bgHex: string, shapesXml: string): string {
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ` +
    `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ` +
    `xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">` +
    `<p:cSld>` +
    `<p:bg><p:bgPr><a:solidFill><a:srgbClr val="${normalizeHex6(bgHex)}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>` +
    `<p:spTree>` +
    `<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>` +
    `<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>` +
    `${shapesXml}` +
    `</p:spTree>` +
    `</p:cSld>` +
    `<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>` +
    `</p:sld>`
  );
}

/**
 * Builds a genuine 16:9 Widescreen PowerPoint (.pptx) Lookbook Presentation
 * with a Cover + Color Palette Slide and individual Visual Reference Board slides.
 */
export async function buildLookbookPptxBytes(params: {
  lookbook: ProjectLookbook;
  sectionFilter?: LookbookDepartmentSectionId | 'all';
}): Promise<Uint8Array> {
  const { lookbook, sectionFilter = 'all' } = params;
  const items =
    sectionFilter === 'all'
      ? lookbook.items || []
      : (lookbook.items || []).filter((it) => it.sectionId === sectionFilter);

  // 16:9 Widescreen PowerPoint EMU dimensions: 13.333" x 7.5" -> 12192000 x 6858000 EMU
  const SLIDE_W = 12192000;
  const SLIDE_H = 6858000;

  const zip = new JSZip();
  const slides: { slideXml: string; rels: { id: string; type: string; target: string }[] }[] = [];
  let mediaCounter = 0;
  const usedExtensions = new Set<'png' | 'jpg'>();

  // --- Slide 1: Cover Slide + Primary Color Palette ---
  const coverShapes: string[] = [];
  let shapeId = 2;

  coverShapes.push(
    buildPptRectShape({
      id: shapeId++,
      name: 'AccentBar',
      x: 685800,
      y: 685800,
      cx: 1200000,
      cy: 72000,
      fillHex: '4C9AFF',
    })
  );
  coverShapes.push(
    buildPptTextBox({
      id: shapeId++,
      name: 'ProjectHeader',
      x: 685800,
      y: 860000,
      cx: 10800000,
      cy: 420000,
      text: `${(lookbook.projectName || 'FILM STUDIO').toUpperCase()}  ·  VISUAL LOOKBOOK & COLOR BIBLE  ·  ${lookbook.aspectRatio || '2.39:1'}`,
      fontSizePt: 13,
      colorHex: '79C0FF',
      bold: true,
    })
  );
  coverShapes.push(
    buildPptTextBox({
      id: shapeId++,
      name: 'CoverTitle',
      x: 685800,
      y: 1380000,
      cx: 10800000,
      cy: 1100000,
      text: lookbook.title || 'Visual Lookbook',
      fontSizePt: 40,
      colorHex: 'FFFFFF',
      bold: true,
    })
  );
  if (lookbook.tagline) {
    coverShapes.push(
      buildPptTextBox({
        id: shapeId++,
        name: 'CoverTagline',
        x: 685800,
        y: 2480000,
        cx: 10200000,
        cy: 560000,
        text: lookbook.tagline,
        fontSizePt: 18,
        colorHex: 'B3D4FF',
        italic: true,
      })
    );
  }
  if (lookbook.visualStatement) {
    coverShapes.push(
      buildPptTextBox({
        id: shapeId++,
        name: 'VisualStatement',
        x: 685800,
        y: 3180000,
        cx: 10400000,
        cy: 1450000,
        text: lookbook.visualStatement,
        fontSizePt: 15,
        colorHex: 'E2E8F0',
      })
    );
  }

  const primarySwatches = (lookbook.primarySwatches || []).slice(0, 6);
  if (primarySwatches.length > 0) {
    coverShapes.push(
      buildPptTextBox({
        id: shapeId++,
        name: 'PaletteLabel',
        x: 685800,
        y: 4920000,
        cx: 6000000,
        cy: 340000,
        text: `COLOR PALETTE  —  ${(lookbook.primaryPaletteName || 'Primary').toUpperCase()}`,
        fontSizePt: 11,
        colorHex: '94A3B8',
        bold: true,
      })
    );
    const swatchW = 1520000;
    const swatchGap = 220000;
    primarySwatches.forEach((hex, idx) => {
      const sx = 685800 + idx * (swatchW + swatchGap);
      coverShapes.push(
        buildPptRectShape({
          id: shapeId++,
          name: `Swatch_${idx + 1}`,
          x: sx,
          y: 5300000,
          cx: swatchW,
          cy: 640000,
          fillHex: hex,
          borderHex: '334155',
        })
      );
      coverShapes.push(
        buildPptTextBox({
          id: shapeId++,
          name: `SwatchLabel_${idx + 1}`,
          x: sx,
          y: 5980000,
          cx: swatchW,
          cy: 320000,
          text: hex.toUpperCase(),
          fontSizePt: 10,
          colorHex: 'CBD5E1',
          bold: true,
          align: 'ctr',
        })
      );
    });
  }

  slides.push({
    slideXml: wrapSlideXml('091E42', coverShapes.join('')),
    rels: [],
  });

  // --- Slides 2..N: One Widescreen Reference Board per Slide ---
  items.forEach((item, idx) => {
    const shapes: string[] = [];
    const rels: { id: string; type: string; target: string }[] = [];
    let sid = 2;

    const secSpec = LOOKBOOK_SECTION_SPECS.find((s) => s.id === item.sectionId);
    const secLabel = secSpec?.label || item.sectionId || 'Visual Reference';

    // Top bar breadcrumb
    shapes.push(
      buildPptTextBox({
        id: sid++,
        name: 'TopMeta',
        x: 548640,
        y: 260000,
        cx: 8600000,
        cy: 340000,
        text: `${lookbook.title}  ·  ${secLabel.toUpperCase()}`,
        fontSizePt: 11,
        colorHex: '79C0FF',
        bold: true,
      })
    );
    shapes.push(
      buildPptTextBox({
        id: sid++,
        name: 'SlideCounter',
        x: 9600000,
        y: 260000,
        cx: 2040000,
        cy: 340000,
        text: `BOARD ${idx + 1} / ${items.length}`,
        fontSizePt: 11,
        colorHex: '94A3B8',
        bold: true,
        align: 'r',
      })
    );

    // Left 16:9 visual frame (embedded binary image if data URL, else framed caption card)
    const imgX = 548640;
    const imgY = 740000;
    const imgCx = 7100000;
    const imgCy = 5300000;

    const parsedImg = parseDataUrlImage(item.imageUrl);
    if (parsedImg) {
      mediaCounter += 1;
      usedExtensions.add(parsedImg.ext);
      const mediaFile = `image${mediaCounter}.${parsedImg.ext}`;
      zip.file(`ppt/media/${mediaFile}`, parsedImg.bytes);
      const imgRelId = 'rId2';
      rels.push({
        id: imgRelId,
        type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image',
        target: `../media/${mediaFile}`,
      });
      shapes.push(
        buildPptImageShape({
          id: sid++,
          name: `BoardImage_${idx + 1}`,
          rId: imgRelId,
          x: imgX,
          y: imgY,
          cx: imgCx,
          cy: imgCy,
        })
      );
    } else {
      shapes.push(
        buildPptRectShape({
          id: sid++,
          name: `ImagePlaceholder_${idx + 1}`,
          x: imgX,
          y: imgY,
          cx: imgCx,
          cy: imgCy,
          fillHex: '161B22',
          borderHex: '30363D',
        })
      );
      shapes.push(
        buildPptTextBox({
          id: sid++,
          name: `ImageCaption_${idx + 1}`,
          x: imgX + 320000,
          y: imgY + 2100000,
          cx: imgCx - 640000,
          cy: 1100000,
          text: `${item.title}\n${item.subtitle || secLabel}`,
          fontSizePt: 16,
          colorHex: 'CBD5E1',
          bold: true,
          align: 'ctr',
        })
      );
    }

    // Right metadata panel
    const rightX = 7980000;
    const rightW = 3660000;
    shapes.push(
      buildPptTextBox({
        id: sid++,
        name: 'SectionBadge',
        x: rightX,
        y: 740000,
        cx: rightW,
        cy: 340000,
        text: secLabel.toUpperCase(),
        fontSizePt: 10,
        colorHex: '60A5FA',
        bold: true,
      })
    );
    shapes.push(
      buildPptTextBox({
        id: sid++,
        name: 'BoardTitle',
        x: rightX,
        y: 1100000,
        cx: rightW,
        cy: 900000,
        text: item.title || `Reference #${idx + 1}`,
        fontSizePt: 22,
        colorHex: 'FFFFFF',
        bold: true,
      })
    );

    const specLine = [item.subtitle, item.aspectRatioTag, item.lightingTag]
      .filter(Boolean)
      .join('  ·  ');
    if (specLine) {
      shapes.push(
        buildPptTextBox({
          id: sid++,
          name: 'BoardSpecs',
          x: rightX,
          y: 2020000,
          cx: rightW,
          cy: 460000,
          text: specLine,
          fontSizePt: 11,
          colorHex: '93C5FD',
          bold: true,
        })
      );
    }

    if (item.notes) {
      shapes.push(
        buildPptTextBox({
          id: sid++,
          name: 'BoardNotes',
          x: rightX,
          y: 2560000,
          cx: rightW,
          cy: 2050000,
          text: item.notes,
          fontSizePt: 12.5,
          colorHex: 'E2E8F0',
        })
      );
    }

    const linkLines: string[] = [];
    if ((item.linkedSceneNumbers || []).length > 0) {
      linkLines.push(`Scenes: ${item.linkedSceneNumbers.map((s) => `Sc ${s}`).join(', ')}`);
    }
    if ((item.linkedCharacterNames || []).length > 0) {
      linkLines.push(`Cast: ${item.linkedCharacterNames.join(', ')}`);
    }
    if ((item.linkedLocationNames || []).length > 0) {
      linkLines.push(`Locations: ${item.linkedLocationNames.join(', ')}`);
    }
    if (linkLines.length > 0) {
      shapes.push(
        buildPptTextBox({
          id: sid++,
          name: 'ScriptLinks',
          x: rightX,
          y: 4720000,
          cx: rightW,
          cy: 720000,
          text: linkLines.join('\n'),
          fontSizePt: 10,
          colorHex: 'C4B5FD',
          fillHex: '1E1B4B',
        })
      );
    }

    const boardSwatches = (item.colorSwatches || []).slice(0, 5);
    if (boardSwatches.length > 0) {
      const swW = 640000;
      const swGap = 110000;
      boardSwatches.forEach((hex, sIdx) => {
        shapes.push(
          buildPptRectShape({
            id: sid++,
            name: `BoardSwatch_${sIdx + 1}`,
            x: rightX + sIdx * (swW + swGap),
            y: 5620000,
            cx: swW,
            cy: 420000,
            fillHex: hex,
            borderHex: '475569',
          })
        );
      });
    }

    slides.push({
      slideXml: wrapSlideXml('0D1117', shapes.join('')),
      rels,
    });
  });

  // Write slide XMLs & slide rels
  const slideOverrides: string[] = [];
  const sldIdLstParts: string[] = [];
  const presRelsParts: string[] = [
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>`,
  ];

  slides.forEach((s, i) => {
    const num = i + 1;
    const relId = `rId${num + 1}`;
    zip.file(`ppt/slides/slide${num}.xml`, s.slideXml);
    const slideRelItems = [
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>`,
      ...s.rels.map(
        (r) => `<Relationship Id="${r.id}" Type="${r.type}" Target="${r.target}"/>`
      ),
    ].join('');
    zip.file(
      `ppt/slides/_rels/slide${num}.xml.rels`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${slideRelItems}</Relationships>`
    );

    slideOverrides.push(
      `<Override PartName="/ppt/slides/slide${num}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
    );
    sldIdLstParts.push(`<p:sldId id="${256 + i}" r:id="${relId}"/>`);
    presRelsParts.push(
      `<Relationship Id="${relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${num}.xml"/>`
    );
  });

  const mediaDefaults: string[] = [];
  if (usedExtensions.has('png')) {
    mediaDefaults.push('<Default Extension="png" ContentType="image/png"/>');
  }
  if (usedExtensions.has('jpg')) {
    mediaDefaults.push('<Default Extension="jpg" ContentType="image/jpeg"/>');
  }

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Default Extension="xml" ContentType="application/xml"/>` +
      `${mediaDefaults.join('')}` +
      `<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>` +
      `<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>` +
      `<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>` +
      `<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>` +
      `${slideOverrides.join('')}` +
      `</Types>`
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>` +
      `</Relationships>`
  );

  zip.file(
    'ppt/presentation.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ` +
      `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ` +
      `xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">` +
      `<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>` +
      `<p:sldIdLst>${sldIdLstParts.join('')}</p:sldIdLst>` +
      `<p:sldSz cx="${SLIDE_W}" cy="${SLIDE_H}"/>` +
      `<p:notesSz cx="6858000" cy="9144000"/>` +
      `</p:presentation>`
  );

  zip.file(
    'ppt/_rels/presentation.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${presRelsParts.join(
        ''
      )}</Relationships>`
  );

  zip.file(
    'ppt/slideMasters/slideMaster1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ` +
      `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ` +
      `xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">` +
      `<p:cSld><p:spTree>` +
      `<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>` +
      `<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>` +
      `</p:spTree></p:cSld>` +
      `<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>` +
      `<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>` +
      `</p:sldMaster>`
  );

  zip.file(
    'ppt/slideMasters/_rels/slideMaster1.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>` +
      `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>` +
      `</Relationships>`
  );

  zip.file(
    'ppt/slideLayouts/slideLayout1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ` +
      `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ` +
      `xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1">` +
      `<p:cSld name="Blank"><p:spTree>` +
      `<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>` +
      `<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>` +
      `</p:spTree></p:cSld>` +
      `<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>` +
      `</p:sldLayout>`
  );

  zip.file(
    'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>` +
      `</Relationships>`
  );

  zip.file(
    'ppt/theme/theme1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="FilmStudioTheme">` +
      `<a:themeElements>` +
      `<a:clrScheme name="FilmStudio">` +
      `<a:dk1><a:srgbClr val="091E42"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>` +
      `<a:dk2><a:srgbClr val="172B4D"/></a:dk2><a:lt2><a:srgbClr val="F4F5F7"/></a:lt2>` +
      `<a:accent1><a:srgbClr val="0052CC"/></a:accent1><a:accent2><a:srgbClr val="4C9AFF"/></a:accent2>` +
      `<a:accent3><a:srgbClr val="00875A"/></a:accent3><a:accent4><a:srgbClr val="FFAB00"/></a:accent4>` +
      `<a:accent5><a:srgbClr val="6554C0"/></a:accent5><a:accent6><a:srgbClr val="DE350B"/></a:accent6>` +
      `<a:hlink><a:srgbClr val="0052CC"/></a:hlink><a:folHlink><a:srgbClr val="6554C0"/></a:folHlink>` +
      `</a:clrScheme>` +
      `<a:fontScheme name="FilmStudio">` +
      `<a:majorFont><a:latin typeface="Calibri"/><a:ea typeface="Nirmala UI"/><a:cs typeface="Nirmala UI"/></a:majorFont>` +
      `<a:minorFont><a:latin typeface="Calibri"/><a:ea typeface="Nirmala UI"/><a:cs typeface="Nirmala UI"/></a:minorFont>` +
      `</a:fontScheme>` +
      `<a:fmtScheme name="FilmStudio">` +
      `<a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>` +
      `<a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>` +
      `<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>` +
      `<a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst>` +
      `</a:fmtScheme>` +
      `</a:themeElements>` +
      `</a:theme>`
  );

  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}
