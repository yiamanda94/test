// 門市抽獎｜總部試算表接收程式 #003
const SECRET = '請改成您自己的密鑰';
const HEAD = ['紀錄編號','抽獎時間','門市','發票號碼','發票日期','金額','獎項','員編','領取','作廢原因'];
const STOCK = ['裝置','門市','品項','總數量','已抽出','剩餘','更新時間'];

function setup() {
  const ss = SpreadsheetApp.getActive();
  ss.setSpreadsheetTimeZone('Asia/Taipei');
  sheet_('紀錄', HEAD);
  sheet_('庫存', STOCK);
  const v = sheet_('總覽', ['各門市抽出次數（不含作廢）']);
  v.getRange('A2').setFormula("=IFERROR(QUERY('紀錄'!A:J,\"select C, count(A) where A is not null and J is null group by C pivot G\",1),\"尚無資料\")");
}

function sheet_(name, head) {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); s.appendRow(head); s.setFrozenRows(1); }
  return s;
}

function safe_(v) {
  v = String(v == null ? '' : v);
  return /^[=+\-@0]/.test(v) ? "'" + v : v;
}

function reply_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.key !== SECRET) return reply_({ ok: false, error: '密鑰錯誤' });

    const log = sheet_('紀錄', HEAD);
    const rows = {};
    log.getDataRange().getValues().forEach((r, i) => { rows[r[0]] = i + 1; });
    d.logs.forEach(l => {
      const row = [safe_(l.id), new Date(l.t), safe_(d.store), safe_(l.no), safe_(l.date), Number(l.amt),
                   safe_(l.prize), safe_(l.who), l.got ? '已領取' : '待領取', l.void ? safe_(l.void) : null];
      if (rows[l.id]) log.getRange(rows[l.id], 1, 1, row.length).setValues([row]);
      else { log.appendRow(row); rows[l.id] = log.getLastRow(); }
    });

    const st = sheet_('庫存', STOCK);
    const old = st.getDataRange().getValues();
    for (let i = old.length - 1; i > 0; i--) if (old[i][0] === d.dev) st.deleteRow(i + 1);
    d.stock.forEach(p => st.appendRow([safe_(d.dev), safe_(d.store), safe_(p.n), p.total, p.used, p.left, new Date()]));
    return reply_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}
