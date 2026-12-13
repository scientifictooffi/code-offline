/**
 * Чистая логика сервера: без SpreadsheetApp и других сервисов Google.
 * В Apps Script это отдельный файл проекта (logic.gs), его функции видны из Code.gs.
 * Тесты (src/data/server.test.ts) исполняют этот же файл без изменений.
 */

var CELLS = ['1AB', '1BA', '2AB', '2BA'];
var ACTIVE_WINDOW_MS = 2 * 60 * 60 * 1000; // прохождение «идёт прямо сейчас» первые 2 часа
var MAX_EVENTS = 200;
var MAX_STRING = 1000; // длиннейший ответ участника — 800 символов
var MAX_SHORT = 64; // type, step
var MAX_DATA_JSON = 2000;
var PROTECTED_ONCE = ['session_id', 'created_at', 'cell', 'group', 'form_order', 'assigned_by'];

function toBool(v) {
  return v === true || String(v).toLowerCase() === 'true';
}

function toMillis(v) {
  if (v instanceof Date) return v.getTime();
  if (typeof v === 'number') return v;
  var t = Date.parse(String(v));
  return isNaN(t) ? NaN : t;
}

/** Ключ задан и совпал. Пустой DATA_KEY закрывает всё. */
function isAuthorized(provided, expected) {
  return typeof expected === 'string' && expected !== '' && provided === expected;
}

/**
 * Сколько прохождений «занимает» каждая ячейка. Считаются не-тестовые строки,
 * которые завершены либо созданы менее 2 часов назад. rows — объекты со столбцами листа.
 */
function countByCell(rows, nowMs) {
  var counts = {};
  CELLS.forEach(function (c) {
    counts[c] = 0;
  });
  rows.forEach(function (r) {
    if (toBool(r.is_test)) return;
    var cell = String(r.cell);
    if (!(cell in counts)) return;
    var created = toMillis(r.created_at);
    var recent = !isNaN(created) && nowMs - created < ACTIVE_WINDOW_MS;
    if (toBool(r.finished) || recent) counts[cell]++;
  });
  return counts;
}

/** Ячейка с минимумом; при равенстве — случайная из равных. */
function pickCell(counts, random) {
  var min = Math.min.apply(
    null,
    CELLS.map(function (c) {
      return counts[c];
    }),
  );
  var pool = CELLS.filter(function (c) {
    return counts[c] === min;
  });
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}

function cellInfo(cell) {
  return { cell: cell, group: Number(cell.charAt(0)), formOrder: cell.slice(1) };
}

function assignCell(rows, nowMs, random) {
  return cellInfo(pickCell(countByCell(rows, nowMs), random));
}

/** События с seq > lastSeq: без повторов внутри пачки, по возрастанию seq. */
function selectNewEvents(events, lastSeq) {
  var seen = {};
  var fresh = [];
  (events || []).forEach(function (ev) {
    var seq = ev && ev.seq;
    if (typeof seq !== 'number' || seq !== Math.floor(seq) || seq <= lastSeq || seen[seq]) return;
    seen[seq] = true;
    fresh.push(ev);
  });
  fresh.sort(function (a, b) {
    return a.seq - b.seq;
  });
  return { events: fresh, maxSeq: fresh.length ? fresh[fresh.length - 1].seq : lastSeq };
}

function cutString(v, max) {
  return typeof v === 'string' && v.length > max ? v.slice(0, max) : v;
}

/** Значение ячейки листа: числа, булевы и null как есть, строки обрезаны, остальное в строку. */
function sanitizeValue(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number' || typeof v === 'boolean') return v;
  if (typeof v === 'string') return cutString(v, MAX_STRING);
  return cutString(JSON.stringify(v), MAX_STRING);
}

function sanitizeData(data) {
  var json = JSON.stringify(data === undefined ? {} : data);
  if (json.length <= MAX_DATA_JSON) return json;
  return JSON.stringify({ truncated: true, preview: json.slice(0, 500) });
}

/** Строка листа events: received_at, session_id, seq, ts, step, type, data. */
function buildEventRows(sessionId, events, receivedAt) {
  return events.map(function (ev) {
    return [
      receivedAt,
      sessionId,
      ev.seq,
      typeof ev.ts === 'number' ? ev.ts : '',
      cutString(String(ev.step === undefined ? '' : ev.step), MAX_SHORT),
      cutString(String(ev.type === undefined ? '' : ev.type), MAX_SHORT),
      sanitizeData(ev.data),
    ];
  });
}

/**
 * Строка листа sessions целиком. head — заголовки, existing — текущая строка или null,
 * incoming — поля от клиента. Переданные поля всегда обновляются; остальные остаются как были.
 * Пишутся только столбцы из заголовка. last_seq клиент менять не может (передаётся в serverFields).
 * session_id, created_at и ячейка, однажды записанные, не перезаписываются.
 */
function buildSessionRow(head, existing, incoming, serverFields) {
  var inc = incoming || {};
  var srv = serverFields || {};
  return head.map(function (h, i) {
    var old = existing ? existing[i] : '';
    if (h in srv) return sanitizeValue(srv[h]);
    if (h === 'last_seq') return old;
    if (h in inc) {
      if (PROTECTED_ONCE.indexOf(h) >= 0 && old !== '' && old !== null && old !== undefined) return old;
      return sanitizeValue(inc[h]);
    }
    return old === undefined ? '' : old;
  });
}

/** Проверка тела POST. Возвращает null, если всё в порядке, иначе код ошибки. */
function validateBody(body) {
  if (!body || typeof body.sessionId !== 'string' || body.sessionId === '' || body.sessionId.length > 64) {
    return 'bad_session_id';
  }
  if (body.events !== undefined && !Array.isArray(body.events)) return 'bad_events';
  if (body.events && body.events.length > MAX_EVENTS) return 'too_many_events';
  return null;
}
