/**
 * «Бот к открытию»: приём данных в Google Таблицу. Бесплатно, без сервера.
 *
 * РАЗВЁРТЫВАНИЕ (около 10 минут)
 * 1. Создайте Google Таблицу. Назовите два листа ровно так: sessions и events.
 * 2. В первую строку листа sessions вставьте заголовки одной строкой (копируйте целиком). Если таблица
 *    положила всё в одну ячейку A1: Данные -> Разделить текст на столбцы, разделитель «запятая».
 *
 * session_id,nickname,created_at,src,cell,group,form_order,assigned_by,is_test,is_mobile,step,finished,intake_python,intake_prog,intake_seen,fast_flag,pre_form,pre_E1,pre_E2,post_form,post_E1,post_E2,ep1_game,ep2_game,ep1_ms,ep2_ms,hints_ep1,hints_ep2,video_pct_1,video_pct_2,video_pct_3,video_pct_4,promise,clue,name_bug,type_bug,order_bug,logic_bug,tested,ending,secret_task,bot_named,path,retell_1,retell_2,retell_3,retell_ms,s1_q1,s1_q2,s1_q3,s1_q4,s1_q5,s1_q6,s2_q1,s2_q2,s2_q3,s2_q4,s2_q5,s2_q6,final_pref,final_why,final_vs_video,final_more,total_ms,last_seq
 *
 *    В первую строку листа events:
 *
 * received_at,session_id,seq,ts,step,type,data
 *
 *    Порядок столбцов можно менять, лишние столбцы можно добавлять: скрипт ищет столбцы по названию
 *    и пишет только те, что есть в заголовке. Столбцы last_seq и session_id обязательны.
 * 3. Расширения -> Apps Script. Вставьте этот файл как Code.gs, а logic.js — как второй файл проекта
 *    (Файлы -> «+» -> Скрипт, имя logic; он станет logic.gs).
 * 4. Проект -> Параметры проекта -> Свойства скрипта -> Добавить: DATA_KEY = любая длинная случайная
 *    строка. Без этого свойства скрипт отклоняет все запросы.
 * 5. Развернуть -> Новое развёртывание -> Веб-приложение: «Выполнять от имени: я», «Доступ: Все».
 *    Разрешите доступ к таблице. Скопируйте URL веб-приложения (заканчивается на /exec).
 *    После любой правки кода делайте «Новая версия» в том же развёртывании, иначе URL останется со старым кодом.
 * 6. В Vercel (Settings -> Environment Variables) задайте VITE_DATA_URL = URL из шага 5 и VITE_DATA_KEY =
 *    то же значение, что DATA_KEY. Пересоберите проект. Служебная страница: /data?key=<VITE_DATA_KEY>.
 *
 * ПРОВЕРКА: откройте <URL>?action=assign&sessionId=test-1&src=open&key=<DATA_KEY> — должен прийти JSON
 * с ячейкой, а в листе sessions появиться строка. Строку test-1 после проверки удалите.
 *
 * ПРАВИЛА
 * - Ячейку выдаёт assign и сразу записывает в sessions (assigned_by = server). Повторный assign с тем же
 *   sessionId возвращает ту же ячейку.
 * - Балансировка: для каждой ячейки считаются не-тестовые строки, которые завершены или созданы менее
 *   2 часов назад. Выдаётся ячейка с минимумом, при равенстве случайная (logic.js: countByCell, pickCell).
 * - События дописываются только если seq больше last_seq сессии, поэтому повторная отправка пачки дублей не даёт.
 * - Запрос без верного key отклоняется ({ok:false}). В одном запросе не больше 200 событий.
 */

var SS = SpreadsheetApp.getActiveSpreadsheet();

function getKey_() {
  return PropertiesService.getScriptProperties().getProperty('DATA_KEY');
}

function json(o) {
  var out = ContentService.createTextOutput(JSON.stringify(o));
  out.setMimeType(ContentService.MimeType.JSON);
  return out;
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (!isAuthorized(p.key, getKey_())) return json({ ok: false, error: 'forbidden' });
  if (p.action === 'assign') return json(assign_(String(p.sessionId || ''), p.src));
  return json({ ok: true });
}

function doPost(e) {
  var body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return json({ ok: false, error: 'bad_json' });
  }
  if (!isAuthorized(body && body.key, getKey_())) return json({ ok: false, error: 'forbidden' });
  var problem = validateBody(body);
  if (problem) return json({ ok: false, error: problem });

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    saveBatch_(body);
  } finally {
    lock.releaseLock();
  }
  return json({ ok: true });
}

/** Заголовок и строки листа sessions как массив объектов. */
function readSessions_() {
  var sh = SS.getSheetByName('sessions');
  var values = sh.getDataRange().getValues();
  var head = values[0];
  var rows = values.slice(1).map(function (r) {
    var o = {};
    head.forEach(function (h, i) {
      o[h] = r[i];
    });
    return o;
  });
  return { sh: sh, head: head, values: values, rows: rows };
}

/** Строка сессии (номер в листе, 1-based) или 0. */
function findRow_(values, head, sessionId) {
  var iId = head.indexOf('session_id');
  for (var i = 1; i < values.length; i++) {
    if (values[i][iId] === sessionId) return i + 1;
  }
  return 0;
}

function writeRow_(sh, row, rowValues) {
  sh.getRange(row, 1, 1, rowValues.length).setValues([rowValues]);
}

function assign_(sessionId, src) {
  if (!sessionId || sessionId.length > 64) return { ok: false, error: 'bad_session_id' };
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var s = readSessions_();
    var iCell = s.head.indexOf('cell');
    var existing = findRow_(s.values, s.head, sessionId);
    if (existing) {
      var info = cellInfo(String(s.values[existing - 1][iCell]));
      return { ok: true, cell: info.cell, group: info.group, formOrder: info.formOrder };
    }
    var chosen = assignCell(s.rows, Date.now(), Math.random);
    var incoming = {
      session_id: sessionId,
      created_at: new Date().toISOString(),
      src: src === 'course' ? 'course' : 'open',
      cell: chosen.cell,
      group: chosen.group,
      form_order: chosen.formOrder,
      assigned_by: 'server',
      is_test: false,
      finished: false,
    };
    var row = buildSessionRow(s.head, null, incoming, { last_seq: 0 });
    writeRow_(s.sh, s.sh.getLastRow() + 1, row);
    return { ok: true, cell: chosen.cell, group: chosen.group, formOrder: chosen.formOrder };
  } finally {
    lock.releaseLock();
  }
}

/** Создаёт строку сессии при отсутствии, всегда обновляет переданные поля, дописывает только новые события. */
function saveBatch_(body) {
  var s = readSessions_();
  var row = findRow_(s.values, s.head, body.sessionId);
  var existing = row ? s.values[row - 1] : null;
  var iLast = s.head.indexOf('last_seq');
  var lastSeq = existing && iLast >= 0 ? Number(existing[iLast]) || 0 : 0;
  var fresh = selectNewEvents(body.events, lastSeq);

  // Сначала события, потом last_seq: сбой между ними даст дубль, а не потерю данных.
  if (fresh.events.length) {
    var ev = SS.getSheetByName('events');
    var evHead = ev.getRange(1, 1, 1, ev.getLastColumn()).getValues()[0];
    var base = buildEventRows(body.sessionId, fresh.events, new Date());
    var evCols = ['received_at', 'session_id', 'seq', 'ts', 'step', 'type', 'data'];
    var rows = base.map(function (r) {
      return evHead.map(function (h) {
        var k = evCols.indexOf(h);
        return k >= 0 ? r[k] : '';
      });
    });
    ev.getRange(ev.getLastRow() + 1, 1, rows.length, evHead.length).setValues(rows);
  }

  var incoming = {};
  var src = body.session || {};
  Object.keys(src).forEach(function (k) {
    incoming[k] = src[k];
  });
  incoming.session_id = body.sessionId;
  if (!existing && !incoming.created_at) incoming.created_at = new Date().toISOString();
  var rowValues = buildSessionRow(s.head, existing, incoming, { last_seq: fresh.maxSeq });
  writeRow_(s.sh, row || s.sh.getLastRow() + 1, rowValues);
}
