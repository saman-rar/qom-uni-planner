import {
  colorForCourse,
  type Course,
  type UserGender,
  UNKNOWN_DAY,
} from '../course.ts';

export type { UserGender };

export type BehsatanRow = Record<string, unknown>;

type XmlNode = {
  name: string;
  attrs: Record<string, string>;
  children: XmlNode[];
  text: string;
};

type ColumnDefinition = {
  name?: string;
  caption?: string;
};

const PERSIAN_DIGITS: Record<string, string> = {
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
};

export function normalizeDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, (char) => PERSIAN_DIGITS[char] ?? char);
}

function normalizeText(value: string): string {
  return normalizeDigits(value)
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[\u200B-\u200F]/g, '')
    .replace(/[يىئ]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeKey(key: string): string {
  return normalizeText(key)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function asString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value === 'boolean') return String(value);
  return '';
}

function stripHtmlTags(value: string): string {
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/p>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function decodeEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function parseAttributes(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([^\s=/>]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(raw))) {
    const name = match[1];
    const value = match[3] ?? match[4] ?? match[5] ?? '';
    attrs[name] = decodeEntities(value);
  }
  return attrs;
}

function parseXml(xml: string): XmlNode | null {
  const cleaned = xml
    .replace(/<\!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<\?[\s\S]*?\?>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  const tokenRegex = /<[^>]+>|[^<]+/g;
  const stack: XmlNode[] = [];
  let root: XmlNode | null = null;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(cleaned))) {
    const token = match[0];
    if (!token) continue;
    if (!token.startsWith('<')) {
      const text = decodeEntities(token).trim();
      if (text && stack.length > 0) {
        stack[stack.length - 1].text += (stack[stack.length - 1].text ? ' ' : '') + text;
      }
      continue;
    }

    if (token.startsWith('</')) {
      stack.pop();
      continue;
    }

    if (token.startsWith('<![CDATA[')) {
      const cdata = token.slice(9, token.endsWith(']]>') ? -3 : undefined);
      if (cdata && stack.length > 0) {
        stack[stack.length - 1].text += cdata;
      }
      continue;
    }

    const selfClosing = /\/\s*>$/.test(token);
    const inner = token.slice(1, token.length - (selfClosing ? 2 : 1)).trim();
    if (!inner || inner.startsWith('!')) continue;
    const spaceIndex = inner.search(/\s/);
    const name = spaceIndex === -1 ? inner : inner.slice(0, spaceIndex);
    const attrRaw = spaceIndex === -1 ? '' : inner.slice(spaceIndex + 1);
    const node: XmlNode = {
      name,
      attrs: parseAttributes(attrRaw),
      children: [],
      text: '',
    };

    if (stack.length > 0) {
      stack[stack.length - 1].children.push(node);
    } else if (!root) {
      root = node;
    }
    if (!selfClosing) stack.push(node);
  }

  return root;
}

function parseColumnDefinitions(value: unknown): ColumnDefinition[] {
  let parsed = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      return [];
    }
  }
  const record = asRecord(parsed);
  if (!record) return [];

  const colsCandidate =
    record.Cols ?? record.Columns ?? record.cols ?? record.columns ?? record.Structure;
  const cols = Array.isArray(colsCandidate) ? colsCandidate : [];
  const result: ColumnDefinition[] = [];
  for (const col of cols) {
    const colRecord = asRecord(col);
    if (!colRecord) continue;
    const nameValue =
      colRecord.Name ?? colRecord.name ?? colRecord.Field ?? colRecord.field;
    const captionValue =
      colRecord.Caption ??
      colRecord.caption ??
      colRecord.Title ??
      colRecord.title;
    result.push({
      name: typeof nameValue === 'string' ? nameValue : undefined,
      caption: typeof captionValue === 'string' ? captionValue : undefined,
    });
  }
  return result;
}

function mapGridAttributes(
  attrs: Record<string, string>,
  columns: ColumnDefinition[],
): Record<string, unknown> {
  const row: Record<string, unknown> = { ...attrs };
  for (let i = 0; i < columns.length; i += 1) {
    const rawKey = `F${i + 1}`;
    if (!(rawKey in attrs)) continue;
    const value = attrs[rawKey];
    const col = columns[i];
    if (col?.name) row[col.name] = value;
    if (col?.caption) row[col.caption] = value;
  }
  return row;
}

const ROW_NODE_NAMES = new Set([
  'row',
  'r',
  'record',
  'item',
  'course',
  'tr',
  'd',
]);

const CONTAINER_NODE_NAMES = new Set([
  'root',
  'rows',
  'grid',
  'table',
  'columns',
  'column',
  'col',
  'header',
  'thead',
  'tbody',
  'data',
  'dataset',
  'result',
]);

function hasAttributeColumns(node: XmlNode): boolean {
  return Object.keys(node.attrs).some((key) => /^F\d+$/i.test(key));
}

function collectRowNodes(root: XmlNode): XmlNode[] {
  const result: XmlNode[] = [];
  const walk = (node: XmlNode, isRoot: boolean) => {
    const lowerName = node.name.toLowerCase();
    const isRow =
      !isRoot &&
      !CONTAINER_NODE_NAMES.has(lowerName) &&
      (ROW_NODE_NAMES.has(lowerName) || hasAttributeColumns(node));

    if (isRow) {
      result.push(node);
      return;
    }
    for (const child of node.children) walk(child, false);
  };
  walk(root, true);

  if (result.length > 0) return result;

  const fallback: XmlNode[] = [];
  const fallbackWalk = (node: XmlNode) => {
    if (node.attrs && Object.keys(node.attrs).length > 0) {
      fallback.push(node);
      return;
    }
    for (const child of node.children) fallbackWalk(child);
  };
  for (const child of root.children) fallbackWalk(child);
  return fallback;
}

function xmlNodeToRow(
  node: XmlNode,
  columns: ColumnDefinition[],
): Record<string, unknown> {
  const attrs: Record<string, string> = {};
  for (const [key, value] of Object.entries(node.attrs)) attrs[key] = value;
  const row = mapGridAttributes(attrs, columns);

  for (const child of node.children) {
    if (child.children.length === 0) {
      const text = (child.text || '').trim();
      if (text) row[child.name] = text;
      for (const [key, value] of Object.entries(child.attrs)) {
        if (key.toLowerCase().includes('value')) row[child.name] = value;
      }
    } else {
      for (const [key, value] of Object.entries(child.attrs)) {
        if (key.toLowerCase().includes('value')) row[child.name] = value;
      }
      if (!row[child.name] && child.text.trim()) row[child.name] = child.text.trim();
    }
  }

  return row;
}

function parseJsonText(value: string): unknown | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return null;
    }
  }
  return null;
}

function rowsFromXmlString(
  xml: string,
  columns: ColumnDefinition[],
): BehsatanRow[] {
  const root = parseXml(xml);
  if (!root) return [];
  const nodes = collectRowNodes(root);
  const rawRows = nodes.map((node) => xmlNodeToRow(node, columns));

  // Some grids include a caption row as the first record when no struc exists.
  if (
    columns.length === 0 &&
    rawRows.length > 1 &&
    Object.keys(rawRows[0]).some((key) => /^F\d+$/i.test(key)) &&
    looksLikeHeaderRow(rawRows[0])
  ) {
    const headerMap = rawRows[0];
    return rawRows.slice(1).map((row) => remapFRow(row, headerMap));
  }

  return rawRows;
}

const HEADER_KEYWORDS = [
  'کددرس',
  'نامدرس',
  'عنواندرس',
  'استاد',
  'واحد',
  'ظرفیت',
  'گروه',
  'کلاس',
  'روز',
  'ساعت',
  'امتحان',
  'coursecode',
  'coursename',
  'course',
  'professor',
  'teacher',
  'unit',
  'capacity',
  'exam',
];

function looksLikeHeaderRow(row: BehsatanRow): boolean {
  const values = Object.values(row)
    .map((value) => normalizeKey(asString(value)))
    .filter(Boolean);
  if (values.length === 0) return false;
  const matches = values.filter((value) =>
    HEADER_KEYWORDS.some(
      (keyword) =>
        value === normalizeKey(keyword) ||
        value.includes(normalizeKey(keyword)),
    ),
  );
  return matches.length >= Math.max(1, Math.floor(values.length / 3));
}

function remapFRow(
  row: BehsatanRow,
  headerRow: BehsatanRow,
): BehsatanRow {
  const mapped: BehsatanRow = {};
  for (const [key, value] of Object.entries(row)) {
    const header = headerRow[key];
    const headerText = asString(header).trim();
    if (headerText) mapped[headerText] = value;
    mapped[key] = value;
  }
  return mapped;
}

function rowsFromHtmlTable(html: string): BehsatanRow[] {
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  const rows: string[][] = [];
  let rowMatch: RegExpExecArray | null;
  while ((rowMatch = rowRegex.exec(html))) {
    const cells: string[] = [];
    const cellRegex = /<(?:td|th)[^>]*>([\s\S]*?)<\/(?:td|th)>/gi;
    let cellMatch: RegExpExecArray | null;
    while ((cellMatch = cellRegex.exec(rowMatch[1]))) {
      cells.push(stripHtmlTags(decodeEntities(cellMatch[1])));
    }
    if (cells.length > 0) rows.push(cells);
  }
  if (rows.length === 0) return [];

  const first = rows[0];
  const firstLooksHeader = first.some((cell) =>
    HEADER_KEYWORDS.some(
      (keyword) =>
        normalizeKey(cell) === normalizeKey(keyword) ||
        normalizeKey(cell).includes(normalizeKey(keyword)),
    ),
  );
  const headers = firstLooksHeader
    ? first.map((cell, index) => cell || `F${index + 1}`)
    : first.map((_, index) => `F${index + 1}`);
  const dataRows = firstLooksHeader ? rows.slice(1) : rows;

  return dataRows.map((cells) => {
    const row: BehsatanRow = {};
    headers.forEach((header, index) => {
      row[header] = cells[index] ?? '';
    });
    return row;
  });
}

function collectRowsFromJsonValue(
  value: unknown,
  columns: ColumnDefinition[],
  output: BehsatanRow[],
  depth = 0,
): void {
  if (depth > 5 || value == null) return;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      const parsed = parseJsonText(trimmed);
      if (parsed !== null && parsed !== undefined) {
        collectRowsFromJsonValue(parsed, columns, output, depth + 1);
      }
      return;
    }
    if (trimmed.includes('<')) {
      if (/<table|<tr/i.test(trimmed)) {
        const htmlRows = rowsFromHtmlTable(trimmed);
        if (htmlRows.length > 0) {
          output.push(...htmlRows);
          return;
        }
      }
      const xmlRows = rowsFromXmlString(trimmed, columns);
      if (xmlRows.length > 0) output.push(...xmlRows);
    }
    return;
  }

  if (Array.isArray(value)) {
    const objectItems = value.filter(
      (item) =>
        item &&
        typeof item === 'object' &&
        !Array.isArray(item),
    );
    if (objectItems.length > 0) {
      for (const item of objectItems) {
        const record = asRecord(item);
        if (!record) continue;
        if ('xml' in record || 'struc' in record) {
          collectRowsFromGridItem(record, output);
        } else {
          output.push(mapGridAttributesKeys(record, columns));
        }
      }
    } else {
      for (const item of value) {
        collectRowsFromJsonValue(item, columns, output, depth + 1);
      }
    }
    return;
  }

  const record = asRecord(value);
  if (!record) return;

  if ('xml' in record || 'struc' in record) {
    collectRowsFromGridItem(record, output);
    const nestedKeys = ['rows', 'data', 'items', 'records', 'result', 'list'];
    for (const key of nestedKeys) {
      if (key in record) {
        collectRowsFromJsonValue(record[key], columns, output, depth + 1);
      }
    }
    return;
  }

  const priorityKeys = [
    'rows',
    'data',
    'items',
    'records',
    'result',
    'list',
    'grid',
    'table',
    'courses',
    'Data',
    'Rows',
    'Items',
    'Result',
  ];
  for (const key of priorityKeys) {
    if (key in record) {
      collectRowsFromJsonValue(record[key], columns, output, depth + 1);
    }
  }
  if (output.length > 0) return;

  // Behsatan reports sometimes store JSON in a named string field.
  for (const [key, entry] of Object.entries(record)) {
    if (/json|data|report|grid|table|result/i.test(key) && typeof entry === 'string') {
      collectRowsFromJsonValue(entry, columns, output, depth + 1);
    }
  }
}

function mapGridAttributesKeys(
  record: Record<string, unknown>,
  columns: ColumnDefinition[],
): BehsatanRow {
  const row: BehsatanRow = { ...record };
  for (let i = 0; i < columns.length; i += 1) {
    const rawKey = `F${i + 1}`;
    if (!(rawKey in record)) continue;
    const value = asString(record[rawKey]);
    const col = columns[i];
    if (col?.name) row[col.name] = value;
    if (col?.caption) row[col.caption] = value;
  }
  return row;
}

function collectRowsFromGridItem(
  item: Record<string, unknown>,
  output: BehsatanRow[],
): void {
  const columns = parseColumnDefinitions(item.struc ?? item.Structure ?? item.columns);
  const xml = item.xml ?? item.Xml ?? item.XML;
  if (typeof xml === 'string' && xml.trim()) {
    output.push(...rowsFromXmlString(xml, columns));
  }
  for (const key of ['json', 'data', 'rows', 'items', 'result']) {
    if (key in item) {
      collectRowsFromJsonValue(item[key], columns, output);
    }
  }
}

function deepCollectRows(value: unknown, output: BehsatanRow[], depth = 0): void {
  if (depth > 5 || value == null || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    const objectRows = value
      .map((item) => asRecord(item))
      .filter((item): item is Record<string, unknown> => item !== null);
    if (objectRows.length > 0) {
      for (const row of objectRows) {
        if (Object.keys(row).length >= 2) output.push(row);
      }
      return;
    }
    for (const item of value) deepCollectRows(item, output, depth + 1);
    return;
  }
  const record = asRecord(value);
  if (!record) return;
  for (const [key, entry] of Object.entries(record)) {
    if (
      entry &&
      typeof entry === 'object' &&
      ['rset', 'grid', 'grd', 'rows', 'data', 'items', 'result', 'list', 'courses'].some(
        (name) => key.toLowerCase().includes(name),
      )
    ) {
      deepCollectRows(entry, output, depth + 1);
    }
  }
}

function normalizeReportRow(row: BehsatanRow): BehsatanRow {
  if (!('C1' in row || 'C2' in row)) return row;
  const mapped: BehsatanRow = { ...row };
  const copy = (rawKey: string, ...labels: string[]) => {
    if (!(rawKey in row)) return;
    const value = row[rawKey];
    if (typeof value !== 'string' && typeof value !== 'number') return;
    for (const label of labels) mapped[label] = value;
  };

  copy('C1', 'کد درس', 'شماره و گروه درس');
  copy('C2', 'نام درس');
  copy('C3', 'تعداد واحد');
  copy('C4', 'واحد عملی');
  copy('C5', 'ظرفیت');
  copy('C6', 'جنسیت');
  copy('C7', 'نام استاد');
  copy('C8', 'ساعات ارائه و امتحان');
  copy('C9', 'محل');
  copy('C10', 'دروس پیش نیاز، هم نیاز، متضاد و معادل');
  copy('C11', 'توضیحات');
  return mapped;
}

export function extractBehsatanCourseRows(response: unknown): {
  rows: BehsatanRow[];
  recognized: boolean;
} {
  const rows: BehsatanRow[] = [];
  let recognized = false;
  const responseRecord = asRecord(response);
  if (!responseRecord) return { rows, recognized };

  const rset = asRecord(responseRecord.rset);
  if (rset && Array.isArray(rset.grd)) {
    recognized = true;
    for (const item of rset.grd) {
      if (typeof item === 'string') {
        collectRowsFromJsonValue(item, [], rows);
      } else {
        const itemRecord = asRecord(item);
        if (!itemRecord) continue;
        if ('xml' in itemRecord || 'struc' in itemRecord) {
          collectRowsFromGridItem(itemRecord, rows);
        } else if (Array.isArray(itemRecord.rows) || Array.isArray(itemRecord.data)) {
          collectRowsFromJsonValue(itemRecord.rows ?? itemRecord.data, [], rows);
        } else if (Object.keys(itemRecord).length > 0) {
          rows.push(itemRecord);
        }
      }
    }
  }

  const outpar = asRecord(responseRecord.outpar);
  if (outpar) {
    const outparKeys = [
      'JsonData',
      'OutJSon',
      'jsonData',
      'data',
      'Data',
      'Rows',
      'rows',
      'Report',
      'report',
      'Result',
      'result',
      'Grid',
      'grid',
      'Table',
      'table',
      'BMt',
    ];
    for (const key of outparKeys) {
      if (key in outpar) {
        const before = rows.length;
        collectRowsFromJsonValue(outpar[key], [], rows);
        if (rows.length > before) recognized = true;
      }
    }
  }

  if (rset) {
    const before = rows.length;
    for (const key of ['n', 'nopt', 'data', 'rows']) {
      if (key in rset) collectRowsFromJsonValue(rset[key], [], rows);
    }
    if (!recognized && rows.length > before) recognized = true;
  }

  if (!recognized) {
    for (const key of ['rows', 'data', 'items', 'result', 'grid', 'table']) {
      if (key in responseRecord) {
        const before = rows.length;
        collectRowsFromJsonValue(responseRecord[key], [], rows);
        if (rows.length > before) recognized = true;
      }
    }
  }

  if (rows.length === 0 && !recognized) {
    deepCollectRows(responseRecord, rows);
    if (rows.length > 0) recognized = true;
  }

  return { rows: rows.map(normalizeReportRow), recognized };
}

const FIELD_ALIASES = {
  courseCode: [
    'coursecode',
    'courseno',
    'lessoncode',
    'lessonnaise',
    'coursecode1',
    'code',
    'courseid',
    'lessonid',
    'کددرس',
    'کددرسوگروه',
    'کدگروه',
    'کد',
    'شمارهدرس',
    'شمارهکاردکس',
    'کددوره',
    'شمارهوگروهدرس',
  ],
  title: [
    'coursename',
    'coursetitle',
    'lessonname',
    'name',
    'title',
    'نامدرس',
    'عنواندرس',
    'عنوان',
    'نام',
    'شرحدرس',
  ],
  professor: [
    'professor',
    'professorname',
    'teacher',
    'teachername',
    'instructor',
    'instructorname',
    'profname',
    'ostad',
    'ناماستاد',
    'استاد',
    'نامدبیر',
    'مدرس',
    'استاددرس',
    'ناممدرس',
    'اعضایهیئتعلمی',
  ],
  units: [
    'units',
    'unit',
    'credits',
    'credit',
    'courseunits',
    'totalunits',
    'تعدادواحد',
    'واحد',
    'واحددرس',
    'واحدمجموع',
    'جمعواحد',
    'واحدکل',
  ],
  theoreticalUnits: [
    'theoreticalunits',
    'theoryunits',
    'نظری',
    'واحد نظری',
    'واحدتئوری',
    'تعدادواحد نظری',
    'تعدادواحدتئوری',
  ],
  practicalUnits: [
    'practicalunits',
    'labunits',
    'عملی',
    'واحد عملی',
    'تعدادواحدعملی',
  ],
  classGroup: [
    'groupno',
    'groupnumber',
    'classno',
    'classnumber',
    'section',
    'sectionno',
    'groups',
    'groupcode',
    'شمارهگروه',
    'شمارهگروهدرس',
    'شمارهکلاس',
    'گروهدرس',
    'گروهکلاس',
    'کلاس',
    'گروه',
  ],
  faculty: [
    'facultyname',
    'faculty',
    'college',
    'collegename',
    'school',
    'دانشکده',
    'نامدانشکده',
  ],
  academicGroup: [
    'groupname',
    'department',
    'departmentname',
    'fieldname',
    'major',
    'majorname',
    'رشته',
    'رشتهتحصیلی',
    'گروهآموزشی',
    'نامگروهآموزشی',
    'گروهآموزشی',
    'گروه تحصیلی',
    'دپارتمان',
    'دانشکده',
  ],
  capacity: [
    'capacity',
    'totalcapacity',
    'classcapacity',
    'seats',
    'limit',
    'ظرفیت',
    'ظرفیتکل',
    'ظرفیتکلاس',
    'حدنصاب',
    'ظرفیتاعلامشده',
  ],
  enrolled: [
    'enrolled',
    'registered',
    'registeredcount',
    'enrolledcount',
    'taken',
    'count',
    'ثبتنام',
    'تعدادثبتنام',
    'ثبتنامشده',
    'تعدادثبتنامشده',
    'پرشده',
    'تعدادثبتنامکنندگان',
  ],
  day: [
    'day',
    'weekday',
    'dayofweek',
    'classday',
    'روز',
    'روزهفته',
    'روزکلاس',
    'روزهایکلاس',
  ],
  time: [
    'classtime',
    'time',
    'schedule',
    'classtimes',
    'timing',
    'زمان',
    'ساعت',
    'ساعتکلاس',
    'زمانکلاس',
    'زمانبرگزاری',
    'ساعتبرگزاری',
    'زمانبرگزاریکلاس',
    'ساعاتارائهوامتحان',
    'ساعاتارائه',
  ],
  startTime: [
    'starttime',
    'start',
    'fromtime',
    'starthour',
    'ساعتشروع',
    'ازساعت',
    'زمانشروع',
    'شروع',
  ],
  endTime: [
    'endtime',
    'end',
    'totime',
    'endhour',
    'ساعتپایان',
    'تاساعت',
    'زمانپایان',
    'پایان',
  ],
  exam: [
    'exam',
    'examdateandtime',
    'examdatetime',
    'examdate',
    'examtime',
    'زمانامتحان',
    'تاریخامتحان',
    'ساعتامتحان',
    'تاریخوساعتامتحان',
    'امتحان',
    'تاریخامتحانوساعت',
    'ساعاتارائهوامتحان',
  ],
  gender: ['جنسیت', 'جنس', 'gender', 'sex'],
} as const;

type RowLookup = {
  entries: Array<[string, string]>;
  exact: Map<string, string>;
};

function buildLookup(row: BehsatanRow): RowLookup {
  const entries: Array<[string, string]> = [];
  const exact = new Map<string, string>();
  for (const [key, value] of Object.entries(row)) {
    const normalizedKey = normalizeKey(key);
    if (!normalizedKey) continue;
    let text: string;
    if (typeof value === 'string') {
      text = value;
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      text = String(value);
    } else {
      continue;
    }
    text = stripHtmlTags(text).trim();
    if (!text) continue;
    entries.push([normalizedKey, text]);
    if (!exact.has(normalizedKey)) exact.set(normalizedKey, text);
  }
  return { entries, exact };
}

function pick(lookup: RowLookup, aliases: readonly string[]): string {
  for (const alias of aliases) {
    const normalizedAlias = normalizeKey(alias);
    if (!normalizedAlias) continue;
    const exact = lookup.exact.get(normalizedAlias);
    if (exact) return exact;
  }
  for (const alias of aliases) {
    const normalizedAlias = normalizeKey(alias);
    if (normalizedAlias.length < 3) continue;
    for (const [key, value] of lookup.entries) {
      if (key.includes(normalizedAlias) || normalizedAlias.includes(key)) {
        if (normalizedAlias.includes(key) && key.length < 3) continue;
        return value;
      }
    }
  }
  return '';
}

function pickAll(lookup: RowLookup, aliases: readonly string[]): string[] {
  const values: string[] = [];
  const seen = new Set<string>();
  const add = (value: string) => {
    if (!value || seen.has(value)) return;
    seen.add(value);
    values.push(value);
  };

  for (const alias of aliases) {
    const normalizedAlias = normalizeKey(alias);
    if (!normalizedAlias) continue;
    const exact = lookup.exact.get(normalizedAlias);
    if (exact) add(exact);
  }
  for (const alias of aliases) {
    const normalizedAlias = normalizeKey(alias);
    if (normalizedAlias.length < 3) continue;
    for (const [key, value] of lookup.entries) {
      if (key.includes(normalizedAlias) || normalizedAlias.includes(key)) {
        if (normalizedAlias.includes(key) && key.length < 3) continue;
        add(value);
      }
    }
  }
  return values;
}

function parseNumber(value: string): number | null {
  const normalized = normalizeDigits(value).replace(/\u066C/g, '');
  const match = normalized.match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseClock(value: string): number | null {
  const normalized = normalizeDigits(value).trim();
  if (!normalized) return null;

  const colonMatch = normalized.match(/(\d{1,2})\s*[:.]\s*(\d{2})/);
  if (colonMatch) {
    const hours = Number(colonMatch[1]);
    const minutes = Number(colonMatch[2]);
    if (hours >= 0 && hours <= 24 && minutes >= 0 && minutes < 60) {
      return hours + minutes / 60;
    }
  }

  const decimalMatch = normalized.match(/\b(\d{1,2})(?:\.(\d+))?\b/);
  if (decimalMatch) {
    const hours = Number(decimalMatch[1]);
    if (hours >= 0 && hours <= 24) {
      if (decimalMatch[2]) {
        const fraction = Number(`0.${decimalMatch[2]}`);
        return hours + fraction;
      }
      return hours;
    }
  }
  return null;
}

const DAY_PATTERNS: Array<{ day: number; patterns: RegExp[] }> = [
  { day: 3, patterns: [/سه\s*شنبه/i, /three\s*shambe/i, /\btuesday\b/i, /\btue\b/i] },
  { day: 2, patterns: [/دو\s*شنبه/i, /\bmonday\b/i, /\bmon\b/i] },
  { day: 5, patterns: [/پنج\s*شنبه/i, /پنجشنبه/i, /\bthursday\b/i, /\bthu\b/i] },
  { day: 1, patterns: [/یک\s*شنبه/i, /\bsunday\b/i, /\bsun\b/i] },
  { day: 4, patterns: [/چهار\s*شنبه/i, /چهارشنبه/i, /\bwednesday\b/i, /\bwed\b/i] },
  { day: 0, patterns: [/شنبه/i, /\bsaturday\b/i, /\bsat\b/i] },
  { day: 6, patterns: [/جمعه/i, /\bfriday\b/i, /\bfri\b/i] },
];

function parseDay(value: string): number {
  const normalized = normalizeText(value);
  if (!normalized) return UNKNOWN_DAY;

  for (const { day, patterns } of DAY_PATTERNS) {
    if (patterns.some((pattern) => pattern.test(normalized))) return day;
  }

  const numeric = normalized.match(/^\d+$/);
  if (numeric) {
    const parsed = Number(numeric[0]);
    if (parsed >= 0 && parsed <= 6) return parsed;
  }
  return UNKNOWN_DAY;
}

function parseSchedule(row: RowLookup): {
  day: number;
  start: number;
  end: number;
} {
  const dayRaw = pick(row, FIELD_ALIASES.day);
  const timeRaw = pick(row, FIELD_ALIASES.time);
  const startRaw = pick(row, FIELD_ALIASES.startTime);
  const endRaw = pick(row, FIELD_ALIASES.endTime);

  // Combined schedule fields can also contain the exam line; exclude it so
  // the exam time is never mistaken for a class time.
  const classTimeRaw = timeRaw.replace(/امتحان[\s\S]*$/i, '').trim();
  const combined = normalizeText(
    [dayRaw, classTimeRaw, startRaw, endRaw].filter(Boolean).join(' '),
  );

  let day = dayRaw ? parseDay(dayRaw) : UNKNOWN_DAY;
  if (day === UNKNOWN_DAY && combined) day = parseDay(combined);

  let start: number | null = null;
  let end: number | null = null;

  const normalizedTime = normalizeDigits(classTimeRaw || combined);
  const rangeMatch = normalizedTime.match(
    /(\d{1,2})\s*(?::|\.)?\s*(\d{2})?\s*(?:-|–|—|تا|الی|to)\s*(\d{1,2})\s*(?::|\.)?\s*(\d{2})?/i,
  );
  if (rangeMatch) {
    const startHour = Number(rangeMatch[1]);
    const startMinute = rangeMatch[2] ? Number(rangeMatch[2]) : 0;
    const endHour = Number(rangeMatch[3]);
    const endMinute = rangeMatch[4] ? Number(rangeMatch[4]) : 0;
    if (
      startHour <= 24 &&
      endHour <= 24 &&
      startMinute < 60 &&
      endMinute < 60
    ) {
      start = startHour + startMinute / 60;
      end = endHour + endMinute / 60;
    }
  }

  if (start === null && startRaw) start = parseClock(startRaw);
  if (end === null && endRaw) end = parseClock(endRaw);

  if (start === null || end === null || end <= start) {
    start = 0;
    end = 0;
  }

  return { day, start, end };
}

function formatExam(row: RowLookup): string {
  const rawValues = pickAll(row, FIELD_ALIASES.exam);
  const raw = rawValues.join(' ');
  if (!raw) return 'اعلام‌نشده';
  const normalized = normalizeText(raw);
  if (/بدون\s*آزمون/i.test(normalized)) return 'بدون آزمون کتبی';

  const examSegmentMatch = normalized.match(/امتحان[\s\S]*/);
  const examSource = examSegmentMatch ? examSegmentMatch[0] : normalized;

  const dateMatch = examSource.match(
    /(\d{4})\s*[/.\-]\s*(\d{1,2})\s*[/.\-]\s*(\d{1,2})/,
  );
  const timeMatch = examSource.match(/(\d{1,2})\s*:\s*(\d{2})/);

  const hasExamMarker = /امتحان|آزمون|exam/i.test(normalized);
  const scheduleFieldKey = normalizeKey('ساعات ارائه و امتحان');
  const hasDedicatedExamField = row.entries.some(
    ([key]) =>
      (key.includes('امتحان') || key.includes('exam')) &&
      key !== scheduleFieldKey,
  );
  if (!hasExamMarker && !hasDedicatedExamField && !dateMatch) {
    return 'اعلام‌نشده';
  }

  const date = dateMatch
    ? `${dateMatch[1]}/${dateMatch[2].padStart(2, '0')}/${dateMatch[3].padStart(2, '0')}`
    : '';
  const time = timeMatch
    ? `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`
    : '';

  if (date && time) return `${date} — ${time}`;
  if (date) return date;
  if (time) return time;
  return /آزمون|امتحان/.test(normalized) ? normalized : 'اعلام‌نشده';
}

function stableHash(value: string): string {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function isHeaderLikeCourseValue(value: string): boolean {
  const normalized = normalizeKey(value);
  if (!normalized) return false;
  return ['کددرس', 'نامدرس', 'عنواندرس', 'استاد', 'واحد', 'ظرفیت'].includes(
    normalized,
  );
}

export function mapBehsatanRowToCourse(row: BehsatanRow): Course | null {
  const lookup = buildLookup(row);
  if (lookup.entries.length === 0) return null;

  const rawCode = pick(lookup, FIELD_ALIASES.courseCode);
  const rawTitle = pick(lookup, FIELD_ALIASES.title);
  if (
    (!rawCode || isHeaderLikeCourseValue(rawCode)) &&
    (!rawTitle || isHeaderLikeCourseValue(rawTitle))
  ) {
    return null;
  }
  if (isHeaderLikeCourseValue(rawTitle)) return null;

  const classGroupRaw = pick(lookup, FIELD_ALIASES.classGroup);
  const classGroup =
    classGroupRaw && /^[\d۰-۹٠-٩]+$/.test(normalizeDigits(classGroupRaw).trim())
      ? normalizeDigits(classGroupRaw).trim()
      : '';

  let code = normalizeText(rawCode);
  if (!code) code = '—';

  const codeLooksComposite = /[-/_\s]\d+$/.test(code);
  if (code !== '—' && classGroup && !codeLooksComposite) {
    code = `${code}-${classGroup}`;
  }

  const title = normalizeText(rawTitle) || (code !== '—' ? `درس ${code}` : '');
  if (!title) return null;

  const professor =
    normalizeText(pick(lookup, FIELD_ALIASES.professor)) || 'اعلام‌نشده';

  const totalUnits = parseNumber(pick(lookup, FIELD_ALIASES.units));
  const theoreticalUnits = parseNumber(
    pick(lookup, FIELD_ALIASES.theoreticalUnits),
  );
  const practicalUnits = parseNumber(
    pick(lookup, FIELD_ALIASES.practicalUnits),
  );
  let units = totalUnits;
  if (units === null) {
    if (theoreticalUnits !== null || practicalUnits !== null) {
      units = (theoreticalUnits ?? 0) + (practicalUnits ?? 0);
    } else {
      units = 0;
    }
  }
  if (!Number.isFinite(units) || units < 0) units = 0;

  const capacityRaw = normalizeText(pick(lookup, FIELD_ALIASES.capacity));
  const enrolledRaw = normalizeText(pick(lookup, FIELD_ALIASES.enrolled));
  let capacity = '—';
  if (capacityRaw && enrolledRaw) capacity = `${enrolledRaw} از ${capacityRaw}`;
  else if (capacityRaw) capacity = capacityRaw;
  else if (enrolledRaw) capacity = `ثبت‌نام‌شده: ${enrolledRaw}`;

  const facultyRaw = normalizeText(pick(lookup, FIELD_ALIASES.faculty));
  let academicGroup = normalizeText(pick(lookup, FIELD_ALIASES.academicGroup));
  // If the only group column is a short numeric class-group, do not use it as
  // the academic group name.
  if (academicGroup && /^[\d۰-۹٠-٩]{1,4}$/.test(academicGroup)) {
    academicGroup = '';
  }
  const faculty = facultyRaw || 'اعلام‌نشده';
  const group = academicGroup || 'اعلام‌نشده';

  const { day, start, end } = parseSchedule(lookup);
  const exam = formatExam(lookup);

  const identitySource =
    code !== '—'
      ? code
      : `${title}|${professor}|${capacity}|${day}|${start}|${end}`;
  const id =
    code !== '—'
      ? normalizeDigits(code).replace(/\s+/g, '').toLowerCase()
      : `behsatan-${stableHash(identitySource)}`;

  return {
    id,
    code,
    title,
    units,
    professor,
    capacity,
    faculty,
    group,
    day,
    start,
    end,
    exam,
    color: colorForCourse(id),
  };
}

export function mapBehsatanRowsToCourses(rows: BehsatanRow[]): Course[] {
  const byId = new Map<string, Course>();
  for (const row of rows) {
    const course = mapBehsatanRowToCourse(row);
    if (!course) continue;
    byId.set(course.id, course);
  }
  return Array.from(byId.values());
}

export type CourseGender = 'male' | 'female' | 'mixed';

export function parseBehsatanCourseGender(row: BehsatanRow): CourseGender | null {
  const lookup = buildLookup(row);
  const raw = pick(lookup, FIELD_ALIASES.gender);
  if (!raw) return null;
  const normalized = normalizeText(raw).toLowerCase();
  if (/مختلط|هردو|هر\s*دو|عمومی|mixed|both/.test(normalized)) {
    return 'mixed';
  }
  if (/زن|خانم|دختر|female|woman|women/.test(normalized)) {
    return 'female';
  }
  if (/مرد|آقا|پسر|male|man|men/.test(normalized)) {
    return 'male';
  }
  return null;
}

export function filterRowsByGender<T extends BehsatanRow>(
  rows: T[],
  gender: UserGender,
): T[] {
  return rows.filter((row) => {
    const courseGender = parseBehsatanCourseGender(row);
    if (!courseGender || courseGender === 'mixed') return true;
    return courseGender === gender;
  });
}

export function parseBehsatanCoursesResponse(
  response: unknown,
  options?: { gender?: UserGender },
): {
  courses: Course[];
  recognized: boolean;
  rowCount: number;
  includedRowCount: number;
} {
  const { rows, recognized } = extractBehsatanCourseRows(response);
  const includedRows = options?.gender
    ? filterRowsByGender(rows, options.gender)
    : rows;
  const courses = mapBehsatanRowsToCourses(includedRows);
  return {
    courses,
    recognized,
    rowCount: rows.length,
    includedRowCount: includedRows.length,
  };
}
