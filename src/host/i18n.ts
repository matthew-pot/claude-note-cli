/**
 * The host's own strings (spec 7th ed. 3.5: 14 languages). Each engine keeps its own catalogue.
 * Translations are from English and have not been checked by native speakers.
 */
import { langOf, type Lang } from "../modes/codex/i18n";

const KEYS = ["secCommon", "setNewNoteMode", "setNewNoteModeDesc", "codexStandalone", "engineFailed", "modeOff", "secModeClaude", "secModeCodex", "ribbonNewNote", "menuNewNoteIn", "settingsFailed"] as const;
export type HostKey = (typeof KEYS)[number];

type Catalog = Record<HostKey, string>;

const EN: Catalog = {
  secCommon: "Common",
  setNewNoteMode: "Mode for new notes",
  setNewNoteModeDesc: "Used for notes that have no mode yet: the trigger in an ordinary note, the ribbon icon, and the status bar when no session note is open. The “New session note” commands make a note of their own mode.",
  codexStandalone: "Codex Note CLI is enabled in this vault, so the Codex mode is off (both would run the same notes). Disable Codex Note CLI and reload Claude Note CLI to use the Codex mode.",
  engineFailed: "Claude Note CLI: the {mode} mode could not start: {error}",
  modeOff: "This mode is off: {reason}",
  secModeClaude: "Claude Code mode",
  secModeCodex: "Codex mode",
  ribbonNewNote: "New session note",
  menuNewNoteIn: "New session note ({mode})",
  settingsFailed: "These settings could not be shown: {error}",
};

const CATALOGS: Record<Lang, Catalog> = {
  en: EN,
  de: {
    secCommon: "Allgemein",
    setNewNoteMode: "Modus für neue Notizen",
    setNewNoteModeDesc: "Gilt für Notizen, die noch keinen Modus haben: der Auslöser in einer gewöhnlichen Notiz, das Symbol in der Seitenleiste und die Statusleiste, wenn keine Sitzungsnotiz geöffnet ist. Die Befehle „Neue Sitzungsnotiz“ erstellen eine Notiz in ihrem eigenen Modus.",
    codexStandalone: "Codex Note CLI ist in diesem Vault aktiviert, daher ist der Codex-Modus aus (beide würden dieselben Notizen ausführen). Deaktivieren Sie Codex Note CLI und laden Sie Claude Note CLI neu, um den Codex-Modus zu nutzen.",
    engineFailed: "Claude Note CLI: Der Modus {mode} konnte nicht starten: {error}",
    modeOff: "Dieser Modus ist aus: {reason}",
    secModeClaude: "Modus Claude Code",
    secModeCodex: "Modus Codex",
    ribbonNewNote: "Neue Sitzungsnotiz",
    menuNewNoteIn: "Neue Sitzungsnotiz ({mode})",
    settingsFailed: "Diese Einstellungen konnten nicht angezeigt werden: {error}",
  },
  es: {
    secCommon: "General",
    setNewNoteMode: "Modo para notas nuevas",
    setNewNoteModeDesc: "Se usa en las notas que aún no tienen modo: el activador en una nota corriente, el icono de la barra lateral y la barra de estado cuando no hay ninguna nota de sesión abierta. Los comandos «Nueva nota de sesión» crean una nota de su propio modo.",
    codexStandalone: "Codex Note CLI está activado en esta bóveda, así que el modo Codex está desactivado (ambos ejecutarían las mismas notas). Desactive Codex Note CLI y vuelva a cargar Claude Note CLI para usar el modo Codex.",
    engineFailed: "Claude Note CLI: no se pudo iniciar el modo {mode}: {error}",
    modeOff: "Este modo está desactivado: {reason}",
    secModeClaude: "Modo Claude Code",
    secModeCodex: "Modo Codex",
    ribbonNewNote: "Nueva nota de sesión",
    menuNewNoteIn: "Nueva nota de sesión ({mode})",
    settingsFailed: "No se pudieron mostrar estos ajustes: {error}",
  },
  fr: {
    secCommon: "Général",
    setNewNoteMode: "Mode des nouvelles notes",
    setNewNoteModeDesc: "S’applique aux notes qui n’ont pas encore de mode : le déclencheur dans une note ordinaire, l’icône du ruban et la barre d’état quand aucune note de session n’est ouverte. Les commandes « Nouvelle note de session » créent une note de leur propre mode.",
    codexStandalone: "Codex Note CLI est activé dans ce coffre, le mode Codex est donc désactivé (les deux exécuteraient les mêmes notes). Désactivez Codex Note CLI et rechargez Claude Note CLI pour utiliser le mode Codex.",
    engineFailed: "Claude Note CLI : le mode {mode} n’a pas pu démarrer : {error}",
    modeOff: "Ce mode est désactivé : {reason}",
    secModeClaude: "Mode Claude Code",
    secModeCodex: "Mode Codex",
    ribbonNewNote: "Nouvelle note de session",
    menuNewNoteIn: "Nouvelle note de session ({mode})",
    settingsFailed: "Impossible d’afficher ces réglages : {error}",
  },
  id: {
    secCommon: "Umum",
    setNewNoteMode: "Mode untuk catatan baru",
    setNewNoteModeDesc: "Dipakai untuk catatan yang belum punya mode: pemicu di catatan biasa, ikon di pita samping, dan bilah status saat tidak ada catatan sesi yang terbuka. Perintah “Catatan sesi baru” membuat catatan dengan modenya sendiri.",
    codexStandalone: "Codex Note CLI aktif di vault ini, jadi mode Codex dimatikan (keduanya akan menjalankan catatan yang sama). Nonaktifkan Codex Note CLI dan muat ulang Claude Note CLI untuk memakai mode Codex.",
    engineFailed: "Claude Note CLI: mode {mode} tidak dapat dimulai: {error}",
    modeOff: "Mode ini mati: {reason}",
    secModeClaude: "Mode Claude Code",
    secModeCodex: "Mode Codex",
    ribbonNewNote: "Catatan sesi baru",
    menuNewNoteIn: "Catatan sesi baru ({mode})",
    settingsFailed: "Pengaturan ini tidak dapat ditampilkan: {error}",
  },
  it: {
    secCommon: "Generale",
    setNewNoteMode: "Modalità per le nuove note",
    setNewNoteModeDesc: "Vale per le note che non hanno ancora una modalità: l’attivatore in una nota normale, l’icona della barra laterale e la barra di stato quando non è aperta nessuna nota di sessione. I comandi «Nuova nota di sessione» creano una nota della propria modalità.",
    codexStandalone: "Codex Note CLI è attivo in questo vault, quindi la modalità Codex è disattivata (entrambi eseguirebbero le stesse note). Disattiva Codex Note CLI e ricarica Claude Note CLI per usare la modalità Codex.",
    engineFailed: "Claude Note CLI: impossibile avviare la modalità {mode}: {error}",
    modeOff: "Questa modalità è disattivata: {reason}",
    secModeClaude: "Modalità Claude Code",
    secModeCodex: "Modalità Codex",
    ribbonNewNote: "Nuova nota di sessione",
    menuNewNoteIn: "Nuova nota di sessione ({mode})",
    settingsFailed: "Impossibile mostrare queste impostazioni: {error}",
  },
  ja: {
    secCommon: "共通",
    setNewNoteMode: "新しいノートのモード",
    setNewNoteModeDesc: "まだモードのないノートに使います（ふつうのノートでのトリガー、リボンのアイコン、セッションノートを開いていないときのステータスバー）。「新しいセッションノート」のコマンドは、それぞれのモードのノートを作ります。",
    codexStandalone: "この Vault では Codex Note CLI が有効なので、Codex モードは止めています（両方が同じノートを実行してしまうため）。Codex モードを使うには、Codex Note CLI を無効にして、Claude Note CLI を読み込み直してください。",
    engineFailed: "Claude Note CLI：{mode} モードを始められませんでした：{error}",
    modeOff: "このモードは止まっています：{reason}",
    secModeClaude: "Claude Code モード",
    secModeCodex: "Codex モード",
    ribbonNewNote: "新しいセッションノート",
    menuNewNoteIn: "新しいセッションノート（{mode}）",
    settingsFailed: "この設定を表示できませんでした：{error}",
  },
  ko: {
    secCommon: "공통",
    setNewNoteMode: "새 노트의 모드",
    setNewNoteModeDesc: "아직 모드가 없는 노트에 쓰입니다. 일반 노트의 트리거, 리본 아이콘, 세션 노트가 열려 있지 않을 때의 상태 표시줄이 해당합니다. “새 세션 노트” 명령은 각자의 모드로 노트를 만듭니다.",
    codexStandalone: "이 보관소에서 Codex Note CLI가 켜져 있어 Codex 모드를 껐습니다(둘이 같은 노트를 실행하게 되므로). Codex 모드를 쓰려면 Codex Note CLI를 끄고 Claude Note CLI를 다시 불러오세요.",
    engineFailed: "Claude Note CLI: {mode} 모드를 시작하지 못했습니다: {error}",
    modeOff: "이 모드는 꺼져 있습니다: {reason}",
    secModeClaude: "Claude Code 모드",
    secModeCodex: "Codex 모드",
    ribbonNewNote: "새 세션 노트",
    menuNewNoteIn: "새 세션 노트 ({mode})",
    settingsFailed: "이 설정을 표시하지 못했습니다: {error}",
  },
  "pt-BR": {
    secCommon: "Geral",
    setNewNoteMode: "Modo para notas novas",
    setNewNoteModeDesc: "Usado nas notas que ainda não têm modo: o gatilho numa nota comum, o ícone da faixa lateral e a barra de status quando nenhuma nota de sessão está aberta. Os comandos “Nova nota de sessão” criam uma nota do próprio modo.",
    codexStandalone: "O Codex Note CLI está ativado neste cofre, então o modo Codex está desligado (os dois executariam as mesmas notas). Desative o Codex Note CLI e recarregue o Claude Note CLI para usar o modo Codex.",
    engineFailed: "Claude Note CLI: não foi possível iniciar o modo {mode}: {error}",
    modeOff: "Este modo está desligado: {reason}",
    secModeClaude: "Modo Claude Code",
    secModeCodex: "Modo Codex",
    ribbonNewNote: "Nova nota de sessão",
    menuNewNoteIn: "Nova nota de sessão ({mode})",
    settingsFailed: "Não foi possível mostrar estas configurações: {error}",
  },
  tr: {
    secCommon: "Genel",
    setNewNoteMode: "Yeni notların modu",
    setNewNoteModeDesc: "Henüz modu olmayan notlar için kullanılır: sıradan bir nottaki tetikleyici, şeritteki simge ve hiçbir oturum notu açık değilken durum çubuğu. “Yeni oturum notu” komutları kendi modlarında not oluşturur.",
    codexStandalone: "Bu kasada Codex Note CLI etkin olduğu için Codex modu kapalı (ikisi aynı notları çalıştırırdı). Codex modunu kullanmak için Codex Note CLI'ı devre dışı bırakıp Claude Note CLI'ı yeniden yükleyin.",
    engineFailed: "Claude Note CLI: {mode} modu başlatılamadı: {error}",
    modeOff: "Bu mod kapalı: {reason}",
    secModeClaude: "Claude Code modu",
    secModeCodex: "Codex modu",
    ribbonNewNote: "Yeni oturum notu",
    menuNewNoteIn: "Yeni oturum notu ({mode})",
    settingsFailed: "Bu ayarlar gösterilemedi: {error}",
  },
  uk: {
    secCommon: "Загальні",
    setNewNoteMode: "Режим для нових нотаток",
    setNewNoteModeDesc: "Застосовується до нотаток, які ще не мають режиму: тригер у звичайній нотатці, значок на бічній стрічці та рядок стану, коли не відкрито жодної нотатки сеансу. Команди «Нова нотатка сеансу» створюють нотатку свого режиму.",
    codexStandalone: "У цьому сховищі увімкнено Codex Note CLI, тому режим Codex вимкнено (обидва виконували б ті самі нотатки). Щоб користуватися режимом Codex, вимкніть Codex Note CLI і перезавантажте Claude Note CLI.",
    engineFailed: "Claude Note CLI: не вдалося запустити режим {mode}: {error}",
    modeOff: "Цей режим вимкнено: {reason}",
    secModeClaude: "Режим Claude Code",
    secModeCodex: "Режим Codex",
    ribbonNewNote: "Нова нотатка сеансу",
    menuNewNoteIn: "Нова нотатка сеансу ({mode})",
    settingsFailed: "Не вдалося показати ці налаштування: {error}",
  },
  vi: {
    secCommon: "Chung",
    setNewNoteMode: "Chế độ cho ghi chú mới",
    setNewNoteModeDesc: "Dùng cho các ghi chú chưa có chế độ: lệnh kích hoạt trong một ghi chú thường, biểu tượng trên thanh bên, và thanh trạng thái khi không mở ghi chú phiên nào. Các lệnh “Ghi chú phiên mới” tạo ghi chú theo chế độ của riêng chúng.",
    codexStandalone: "Codex Note CLI đang bật trong kho này nên chế độ Codex đã tắt (cả hai sẽ chạy cùng một ghi chú). Hãy tắt Codex Note CLI và tải lại Claude Note CLI để dùng chế độ Codex.",
    engineFailed: "Claude Note CLI: không khởi động được chế độ {mode}: {error}",
    modeOff: "Chế độ này đang tắt: {reason}",
    secModeClaude: "Chế độ Claude Code",
    secModeCodex: "Chế độ Codex",
    ribbonNewNote: "Ghi chú phiên mới",
    menuNewNoteIn: "Ghi chú phiên mới ({mode})",
    settingsFailed: "Không hiển thị được các cài đặt này: {error}",
  },
  "zh-Hans": {
    secCommon: "通用",
    setNewNoteMode: "新笔记的模式",
    setNewNoteModeDesc: "用于尚无模式的笔记：普通笔记中的触发词、功能区图标，以及未打开会话笔记时的状态栏。“新建会话笔记”命令会创建各自模式的笔记。",
    codexStandalone: "此仓库中已启用 Codex Note CLI，因此 Codex 模式已关闭（两者会运行同一批笔记）。要使用 Codex 模式，请停用 Codex Note CLI 并重新加载 Claude Note CLI。",
    engineFailed: "Claude Note CLI：无法启动 {mode} 模式：{error}",
    modeOff: "此模式已关闭：{reason}",
    secModeClaude: "Claude Code 模式",
    secModeCodex: "Codex 模式",
    ribbonNewNote: "新建会话笔记",
    menuNewNoteIn: "新建会话笔记（{mode}）",
    settingsFailed: "无法显示这些设置：{error}",
  },
  "zh-Hant": {
    secCommon: "一般",
    setNewNoteMode: "新筆記的模式",
    setNewNoteModeDesc: "用於尚無模式的筆記：一般筆記中的觸發詞、功能區圖示，以及未開啟工作階段筆記時的狀態列。「新增工作階段筆記」指令會建立各自模式的筆記。",
    codexStandalone: "此保管庫已啟用 Codex Note CLI，因此 Codex 模式已關閉（兩者會執行同一批筆記）。若要使用 Codex 模式，請停用 Codex Note CLI 並重新載入 Claude Note CLI。",
    engineFailed: "Claude Note CLI：無法啟動 {mode} 模式：{error}",
    modeOff: "此模式已關閉：{reason}",
    secModeClaude: "Claude Code 模式",
    secModeCodex: "Codex 模式",
    ribbonNewNote: "新增工作階段筆記",
    menuNewNoteIn: "新增工作階段筆記（{mode}）",
    settingsFailed: "無法顯示這些設定：{error}",
  },
};

let current: Lang = "en";

export function setHostLang(obsidianLang: unknown): Lang {
  current = langOf(obsidianLang);
  return current;
}

export function ht(key: HostKey, vars: Record<string, string> = {}): string {
  const s = CATALOGS[current]?.[key] ?? EN[key];
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? vars[k] : m));
}

/** For the tests: every catalogue has every key, and no other. */
export function hostCatalogProblems(): string[] {
  const out: string[] = [];
  for (const [lang, cat] of Object.entries(CATALOGS)) {
    for (const k of KEYS) if (typeof cat[k] !== "string" || cat[k].length === 0) out.push(`${lang}: missing ${k}`);
    for (const k of Object.keys(cat)) if (!(KEYS as readonly string[]).includes(k)) out.push(`${lang}: extra ${k}`);
    for (const k of KEYS) {
      const want = (EN[k].match(/\{\w+\}/g) ?? []).sort().join();
      const got = (cat[k].match(/\{\w+\}/g) ?? []).sort().join();
      if (want !== got) out.push(`${lang}: ${k} placeholders ${got} ≠ ${want}`);
    }
  }
  return out;
}
