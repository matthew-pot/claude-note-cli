/**
 * The chat panel's strings (spec 7th ed. 3.5 as restated on 2026-11-30): German, Spanish, French,
 * Indonesian, Italian, Japanese, Korean, Portuguese (Brazil), Turkish, Ukrainian, Vietnamese,
 * Chinese (Simplified), Chinese (Traditional) and English. Any other Obsidian language shows English.
 * With Obsidian's "English (GB)", dates and times are written the UK way (day/month/year, 24-hour).
 * Translations are from English and have not been checked by native speakers.
 */
import { langOf, type Lang } from "../modes/codex/i18n";

const EN = {
  viewTitle: "Chat",
  viewTitleNote: "Chat · {note}",
  noteNone: "No note",
  noteChip: "Note: {note}",
  noteMenuActive: "Use the active note",
  noteMenuNone: "No note",
  reflectOn: "Writing into the note",
  reflectOff: "Not writing into the note",
  reflectTip: "Click to switch whether this chat is written into the note",
  reflectNeedsNote: "Choose a note to write the chat into it.",
  permLabel: "Permission mode",
  permDefault: "Ask before changes",
  permAcceptEdits: "Accept edits",
  permPlan: "Plan only",
  menuMore: "More",
  menuNew: "New conversation",
  stop: "Stop",
  placeholderEnter: "Message Claude Code. / commands, @ files, [[ notes. Enter sends, Shift+Enter starts a new line.",
  placeholderMod: "Message Claude Code. / commands, @ files, [[ notes. Ctrl/Cmd+Enter sends.",
  you: "You",
  agent: "Claude Code",
  working: "Working…",
  activityTitle: "Activity ({list})",
  activityPlain: "Activity",
  promptLabel: "Prompt",
  foldLabel: "Before the branch",
  toolRead: "read",
  toolEdit: "edited",
  toolWrite: "wrote",
  toolBash: "ran",
  toolGrep: "searched",
  toolGlob: "listed",
  toolWeb: "web",
  toolTask: "agents",
  toolOther: "other",
  noticeToldEdits: "Claude Code was told about your edits to turn {turns}.",
  noticeForked: "Branched from turn {n}.",
  noticeRebuilt: "Claude Code's record of this conversation was gone, so it was started again from the note.",
  noticeNoteGone: "The note was not found, so this turn was not written into it.",
  noticeReflectFailed: "Could not write into the note: {msg}",
  forkQuestion: "You changed your prompt in turn {n}.",
  forkFiles: "From that turn on, Claude Code changed {n} file(s). They stay as they are now.",
  forkBtn: "Branch from here",
  continueBtn: "Keep going",
  cancelBtn: "Cancel",
  noClaude: "Claude Code was not found. Set its path in the settings (Claude Code mode).",
  turnFailed: "Claude Code stopped: {msg}",
  busy: "Claude Code is still working. Press Esc or Stop to stop it.",
  blocked: "Claude Note CLI keeps Claude Code away from {what}.",
  turnEdit: "This edit would change the chat written into the note.",
  cmdOpenPanel: "Open the chat panel",
  cmdSendSelection: "Send the selection to the chat panel",
  slashClear: "Start a new conversation",
  setPanelHeading: "Chat panel",
  setReflectDefault: "Write new chats into the note",
  setReflectDefaultDesc: "The starting state of the switch in a new chat. It can be changed at any time with the switch in the panel.",
  setTellEdits: "Tell Claude Code about edited replies",
  setTellEditsDesc: "When you change Claude Code's earlier reply in the note, the next message says so and gives the text before and after.",
  setTurnEdits: "When Claude Code edits the chat written into a note",
  setTurnEditsAsk: "Ask",
  setTurnEditsDeny: "Refuse",
  setTurnEditsAllow: "Allow",
  setRebuildLimit: "Earlier chat sent again when Claude Code's record is gone (characters)",
  setRebuildLimitDesc: "Claude Code deletes its records after 30 days by default. The chat kept in the note is then sent as background, newest first, up to this length.",
  setSendKey: "Send with",
  setSendEnter: "Enter",
  setSendMod: "Ctrl/Cmd+Enter",
};

export type PanelKey = keyof typeof EN;
type Catalog = Record<PanelKey, string>;

const DE: Catalog = {
  viewTitle: "Chat", viewTitleNote: "Chat · {note}", noteNone: "Keine Notiz", noteChip: "Notiz: {note}", noteMenuActive: "Aktive Notiz verwenden", noteMenuNone: "Keine Notiz",
  reflectOn: "Schreibt in die Notiz", reflectOff: "Schreibt nicht in die Notiz", reflectTip: "Klicken, um umzuschalten, ob dieser Chat in die Notiz geschrieben wird", reflectNeedsNote: "Wählen Sie eine Notiz, um den Chat hineinzuschreiben.",
  permLabel: "Berechtigungsmodus", permDefault: "Vor Änderungen fragen", permAcceptEdits: "Änderungen annehmen", permPlan: "Nur planen",
  menuMore: "Mehr", menuNew: "Neues Gespräch", stop: "Stopp",
  placeholderEnter: "Nachricht an Claude Code. / Befehle, @ Dateien, [[ Notizen. Enter sendet, Umschalt+Enter beginnt eine neue Zeile.",
  placeholderMod: "Nachricht an Claude Code. / Befehle, @ Dateien, [[ Notizen. Strg/Cmd+Enter sendet.",
  you: "Sie", agent: "Claude Code", working: "Arbeitet …",
  activityTitle: "Aktivität ({list})", activityPlain: "Aktivität", promptLabel: "Anweisung", foldLabel: "Vor der Verzweigung",
  toolRead: "gelesen", toolEdit: "bearbeitet", toolWrite: "geschrieben", toolBash: "ausgeführt", toolGrep: "gesucht", toolGlob: "aufgelistet", toolWeb: "Web", toolTask: "Agenten", toolOther: "sonstige",
  noticeToldEdits: "Claude Code wurde über Ihre Änderungen an Runde {turns} informiert.", noticeForked: "Ab Runde {n} verzweigt.", noticeRebuilt: "Die Aufzeichnung dieses Gesprächs bei Claude Code war nicht mehr vorhanden; es wurde aus der Notiz neu gestartet.", noticeNoteGone: "Die Notiz wurde nicht gefunden; diese Runde wurde nicht hineingeschrieben.", noticeReflectFailed: "Konnte nicht in die Notiz schreiben: {msg}",
  forkQuestion: "Sie haben Ihre Anweisung in Runde {n} geändert.", forkFiles: "Ab dieser Runde hat Claude Code {n} Datei(en) geändert. Sie bleiben, wie sie jetzt sind.", forkBtn: "Ab hier verzweigen", continueBtn: "Weitermachen", cancelBtn: "Abbrechen",
  noClaude: "Claude Code wurde nicht gefunden. Legen Sie den Pfad in den Einstellungen fest (Modus Claude Code).", turnFailed: "Claude Code hat angehalten: {msg}", busy: "Claude Code arbeitet noch. Drücken Sie Esc oder Stopp, um es anzuhalten.",
  blocked: "Claude Note CLI hält Claude Code von {what} fern.", turnEdit: "Diese Änderung würde den in die Notiz geschriebenen Chat verändern.",
  cmdOpenPanel: "Chatbereich öffnen", cmdSendSelection: "Auswahl an den Chatbereich senden", slashClear: "Neues Gespräch beginnen",
  setPanelHeading: "Chatbereich", setReflectDefault: "Neue Chats in die Notiz schreiben", setReflectDefaultDesc: "Der Anfangszustand des Schalters in einem neuen Chat. Er lässt sich jederzeit mit dem Schalter im Bereich ändern.",
  setTellEdits: "Claude Code über bearbeitete Antworten informieren", setTellEditsDesc: "Wenn Sie eine frühere Antwort von Claude Code in der Notiz ändern, sagt die nächste Nachricht das und gibt den Text vorher und nachher an.",
  setTurnEdits: "Wenn Claude Code den in eine Notiz geschriebenen Chat bearbeitet", setTurnEditsAsk: "Fragen", setTurnEditsDeny: "Ablehnen", setTurnEditsAllow: "Erlauben",
  setRebuildLimit: "Früherer Chat, der erneut gesendet wird, wenn die Aufzeichnung von Claude Code fehlt (Zeichen)", setRebuildLimitDesc: "Claude Code löscht seine Aufzeichnungen standardmäßig nach 30 Tagen. Dann wird der in der Notiz gespeicherte Chat als Hintergrund gesendet, das Neueste zuerst, bis zu dieser Länge.",
  setSendKey: "Senden mit", setSendEnter: "Enter", setSendMod: "Strg/Cmd+Enter",
};

const ES: Catalog = {
  viewTitle: "Chat", viewTitleNote: "Chat · {note}", noteNone: "Sin nota", noteChip: "Nota: {note}", noteMenuActive: "Usar la nota activa", noteMenuNone: "Sin nota",
  reflectOn: "Escribiendo en la nota", reflectOff: "Sin escribir en la nota", reflectTip: "Haga clic para cambiar si este chat se escribe en la nota", reflectNeedsNote: "Elija una nota para escribir el chat en ella.",
  permLabel: "Modo de permisos", permDefault: "Preguntar antes de cambios", permAcceptEdits: "Aceptar ediciones", permPlan: "Solo planificar",
  menuMore: "Más", menuNew: "Nueva conversación", stop: "Detener",
  placeholderEnter: "Mensaje a Claude Code. / comandos, @ archivos, [[ notas. Intro envía, Mayús+Intro empieza una línea nueva.",
  placeholderMod: "Mensaje a Claude Code. / comandos, @ archivos, [[ notas. Ctrl/Cmd+Intro envía.",
  you: "Usted", agent: "Claude Code", working: "Trabajando…",
  activityTitle: "Actividad ({list})", activityPlain: "Actividad", promptLabel: "Instrucción", foldLabel: "Antes de la bifurcación",
  toolRead: "leído", toolEdit: "editado", toolWrite: "escrito", toolBash: "ejecutado", toolGrep: "buscado", toolGlob: "listado", toolWeb: "web", toolTask: "agentes", toolOther: "otros",
  noticeToldEdits: "Se informó a Claude Code de sus cambios en el turno {turns}.", noticeForked: "Bifurcado desde el turno {n}.", noticeRebuilt: "El registro de esta conversación en Claude Code ya no existía, así que se reinició a partir de la nota.", noticeNoteGone: "No se encontró la nota, así que este turno no se escribió en ella.", noticeReflectFailed: "No se pudo escribir en la nota: {msg}",
  forkQuestion: "Cambió su instrucción en el turno {n}.", forkFiles: "Desde ese turno, Claude Code cambió {n} archivo(s). Se quedan como están ahora.", forkBtn: "Bifurcar desde aquí", continueBtn: "Seguir", cancelBtn: "Cancelar",
  noClaude: "No se encontró Claude Code. Indique su ruta en los ajustes (modo Claude Code).", turnFailed: "Claude Code se detuvo: {msg}", busy: "Claude Code sigue trabajando. Pulse Esc o Detener para pararlo.",
  blocked: "Claude Note CLI mantiene a Claude Code alejado de {what}.", turnEdit: "Esta edición cambiaría el chat escrito en la nota.",
  cmdOpenPanel: "Abrir el panel de chat", cmdSendSelection: "Enviar la selección al panel de chat", slashClear: "Empezar una conversación nueva",
  setPanelHeading: "Panel de chat", setReflectDefault: "Escribir los chats nuevos en la nota", setReflectDefaultDesc: "El estado inicial del interruptor en un chat nuevo. Se puede cambiar en cualquier momento con el interruptor del panel.",
  setTellEdits: "Informar a Claude Code de las respuestas editadas", setTellEditsDesc: "Cuando cambia una respuesta anterior de Claude Code en la nota, el siguiente mensaje lo indica y da el texto de antes y de después.",
  setTurnEdits: "Cuando Claude Code edita el chat escrito en una nota", setTurnEditsAsk: "Preguntar", setTurnEditsDeny: "Rechazar", setTurnEditsAllow: "Permitir",
  setRebuildLimit: "Chat anterior que se vuelve a enviar si falta el registro de Claude Code (caracteres)", setRebuildLimitDesc: "Claude Code borra sus registros a los 30 días de forma predeterminada. Entonces el chat guardado en la nota se envía como contexto, lo más reciente primero, hasta esta longitud.",
  setSendKey: "Enviar con", setSendEnter: "Intro", setSendMod: "Ctrl/Cmd+Intro",
};

const FR: Catalog = {
  viewTitle: "Chat", viewTitleNote: "Chat · {note}", noteNone: "Aucune note", noteChip: "Note : {note}", noteMenuActive: "Utiliser la note active", noteMenuNone: "Aucune note",
  reflectOn: "Écrit dans la note", reflectOff: "N’écrit pas dans la note", reflectTip: "Cliquez pour choisir si ce chat est écrit dans la note", reflectNeedsNote: "Choisissez une note pour y écrire le chat.",
  permLabel: "Mode d’autorisation", permDefault: "Demander avant les modifications", permAcceptEdits: "Accepter les modifications", permPlan: "Planifier seulement",
  menuMore: "Plus", menuNew: "Nouvelle conversation", stop: "Arrêter",
  placeholderEnter: "Message à Claude Code. / commandes, @ fichiers, [[ notes. Entrée envoie, Maj+Entrée commence une nouvelle ligne.",
  placeholderMod: "Message à Claude Code. / commandes, @ fichiers, [[ notes. Ctrl/Cmd+Entrée envoie.",
  you: "Vous", agent: "Claude Code", working: "En cours…",
  activityTitle: "Activité ({list})", activityPlain: "Activité", promptLabel: "Instruction", foldLabel: "Avant la bifurcation",
  toolRead: "lu", toolEdit: "modifié", toolWrite: "écrit", toolBash: "exécuté", toolGrep: "cherché", toolGlob: "listé", toolWeb: "web", toolTask: "agents", toolOther: "autres",
  noticeToldEdits: "Claude Code a été informé de vos modifications au tour {turns}.", noticeForked: "Bifurcation à partir du tour {n}.", noticeRebuilt: "L’enregistrement de cette conversation chez Claude Code n’existait plus ; elle a été reprise à partir de la note.", noticeNoteGone: "La note est introuvable ; ce tour n’y a pas été écrit.", noticeReflectFailed: "Impossible d’écrire dans la note : {msg}",
  forkQuestion: "Vous avez modifié votre instruction au tour {n}.", forkFiles: "Depuis ce tour, Claude Code a modifié {n} fichier(s). Ils restent tels qu’ils sont.", forkBtn: "Bifurquer ici", continueBtn: "Continuer", cancelBtn: "Annuler",
  noClaude: "Claude Code est introuvable. Indiquez son chemin dans les réglages (mode Claude Code).", turnFailed: "Claude Code s’est arrêté : {msg}", busy: "Claude Code travaille encore. Appuyez sur Échap ou Arrêter pour l’arrêter.",
  blocked: "Claude Note CLI tient Claude Code à l’écart de {what}.", turnEdit: "Cette modification changerait le chat écrit dans la note.",
  cmdOpenPanel: "Ouvrir le panneau de chat", cmdSendSelection: "Envoyer la sélection au panneau de chat", slashClear: "Commencer une nouvelle conversation",
  setPanelHeading: "Panneau de chat", setReflectDefault: "Écrire les nouveaux chats dans la note", setReflectDefaultDesc: "L’état de départ de l’interrupteur dans un nouveau chat. Il peut être changé à tout moment avec l’interrupteur du panneau.",
  setTellEdits: "Informer Claude Code des réponses modifiées", setTellEditsDesc: "Quand vous modifiez une réponse précédente de Claude Code dans la note, le message suivant le signale et donne le texte avant et après.",
  setTurnEdits: "Quand Claude Code modifie le chat écrit dans une note", setTurnEditsAsk: "Demander", setTurnEditsDeny: "Refuser", setTurnEditsAllow: "Autoriser",
  setRebuildLimit: "Chat précédent renvoyé quand l’enregistrement de Claude Code a disparu (caractères)", setRebuildLimitDesc: "Par défaut, Claude Code supprime ses enregistrements après 30 jours. Le chat conservé dans la note est alors envoyé comme contexte, le plus récent d’abord, jusqu’à cette longueur.",
  setSendKey: "Envoyer avec", setSendEnter: "Entrée", setSendMod: "Ctrl/Cmd+Entrée",
};

const ID: Catalog = {
  viewTitle: "Obrolan", viewTitleNote: "Obrolan · {note}", noteNone: "Tanpa catatan", noteChip: "Catatan: {note}", noteMenuActive: "Pakai catatan yang aktif", noteMenuNone: "Tanpa catatan",
  reflectOn: "Menulis ke catatan", reflectOff: "Tidak menulis ke catatan", reflectTip: "Klik untuk mengubah apakah obrolan ini ditulis ke catatan", reflectNeedsNote: "Pilih catatan untuk menulis obrolan ke dalamnya.",
  permLabel: "Mode izin", permDefault: "Tanya sebelum perubahan", permAcceptEdits: "Terima suntingan", permPlan: "Hanya merencanakan",
  menuMore: "Lainnya", menuNew: "Percakapan baru", stop: "Hentikan",
  placeholderEnter: "Pesan untuk Claude Code. / perintah, @ berkas, [[ catatan. Enter mengirim, Shift+Enter membuat baris baru.",
  placeholderMod: "Pesan untuk Claude Code. / perintah, @ berkas, [[ catatan. Ctrl/Cmd+Enter mengirim.",
  you: "Anda", agent: "Claude Code", working: "Sedang bekerja…",
  activityTitle: "Aktivitas ({list})", activityPlain: "Aktivitas", promptLabel: "Instruksi", foldLabel: "Sebelum percabangan",
  toolRead: "dibaca", toolEdit: "disunting", toolWrite: "ditulis", toolBash: "dijalankan", toolGrep: "dicari", toolGlob: "didaftar", toolWeb: "web", toolTask: "agen", toolOther: "lainnya",
  noticeToldEdits: "Claude Code diberi tahu tentang suntingan Anda pada giliran {turns}.", noticeForked: "Bercabang dari giliran {n}.", noticeRebuilt: "Catatan percakapan ini di Claude Code sudah hilang, jadi percakapan dimulai lagi dari catatan.", noticeNoteGone: "Catatan tidak ditemukan, jadi giliran ini tidak ditulis ke sana.", noticeReflectFailed: "Tidak dapat menulis ke catatan: {msg}",
  forkQuestion: "Anda mengubah instruksi pada giliran {n}.", forkFiles: "Sejak giliran itu, Claude Code mengubah {n} berkas. Berkas tetap seperti sekarang.", forkBtn: "Bercabang dari sini", continueBtn: "Lanjutkan", cancelBtn: "Batal",
  noClaude: "Claude Code tidak ditemukan. Atur jalurnya di pengaturan (mode Claude Code).", turnFailed: "Claude Code berhenti: {msg}", busy: "Claude Code masih bekerja. Tekan Esc atau Hentikan untuk menghentikannya.",
  blocked: "Claude Note CLI menjauhkan Claude Code dari {what}.", turnEdit: "Suntingan ini akan mengubah obrolan yang ditulis di catatan.",
  cmdOpenPanel: "Buka panel obrolan", cmdSendSelection: "Kirim pilihan ke panel obrolan", slashClear: "Mulai percakapan baru",
  setPanelHeading: "Panel obrolan", setReflectDefault: "Tulis obrolan baru ke catatan", setReflectDefaultDesc: "Keadaan awal sakelar pada obrolan baru. Dapat diubah kapan saja dengan sakelar di panel.",
  setTellEdits: "Beri tahu Claude Code tentang jawaban yang disunting", setTellEditsDesc: "Saat Anda mengubah jawaban Claude Code sebelumnya di catatan, pesan berikutnya menyebutkannya dan memberikan teks sebelum dan sesudahnya.",
  setTurnEdits: "Saat Claude Code menyunting obrolan yang ditulis di catatan", setTurnEditsAsk: "Tanya", setTurnEditsDeny: "Tolak", setTurnEditsAllow: "Izinkan",
  setRebuildLimit: "Obrolan sebelumnya yang dikirim ulang saat catatan Claude Code hilang (karakter)", setRebuildLimitDesc: "Secara bawaan Claude Code menghapus catatannya setelah 30 hari. Obrolan yang tersimpan di catatan lalu dikirim sebagai latar, yang terbaru lebih dulu, sampai panjang ini.",
  setSendKey: "Kirim dengan", setSendEnter: "Enter", setSendMod: "Ctrl/Cmd+Enter",
};

const IT: Catalog = {
  viewTitle: "Chat", viewTitleNote: "Chat · {note}", noteNone: "Nessuna nota", noteChip: "Nota: {note}", noteMenuActive: "Usa la nota attiva", noteMenuNone: "Nessuna nota",
  reflectOn: "Scrive nella nota", reflectOff: "Non scrive nella nota", reflectTip: "Fai clic per scegliere se questa chat viene scritta nella nota", reflectNeedsNote: "Scegli una nota in cui scrivere la chat.",
  permLabel: "Modalità dei permessi", permDefault: "Chiedi prima delle modifiche", permAcceptEdits: "Accetta le modifiche", permPlan: "Solo pianificazione",
  menuMore: "Altro", menuNew: "Nuova conversazione", stop: "Ferma",
  placeholderEnter: "Messaggio a Claude Code. / comandi, @ file, [[ note. Invio invia, Maiusc+Invio va a capo.",
  placeholderMod: "Messaggio a Claude Code. / comandi, @ file, [[ note. Ctrl/Cmd+Invio invia.",
  you: "Tu", agent: "Claude Code", working: "Al lavoro…",
  activityTitle: "Attività ({list})", activityPlain: "Attività", promptLabel: "Istruzione", foldLabel: "Prima della diramazione",
  toolRead: "letti", toolEdit: "modificati", toolWrite: "scritti", toolBash: "eseguiti", toolGrep: "cercati", toolGlob: "elencati", toolWeb: "web", toolTask: "agenti", toolOther: "altri",
  noticeToldEdits: "Claude Code è stato informato delle tue modifiche al turno {turns}.", noticeForked: "Diramato dal turno {n}.", noticeRebuilt: "La registrazione di questa conversazione in Claude Code non esisteva più, quindi è ripartita dalla nota.", noticeNoteGone: "La nota non è stata trovata, quindi questo turno non vi è stato scritto.", noticeReflectFailed: "Impossibile scrivere nella nota: {msg}",
  forkQuestion: "Hai cambiato la tua istruzione al turno {n}.", forkFiles: "Da quel turno, Claude Code ha modificato {n} file. Restano come sono ora.", forkBtn: "Dirama da qui", continueBtn: "Continua", cancelBtn: "Annulla",
  noClaude: "Claude Code non è stato trovato. Imposta il percorso nelle impostazioni (modalità Claude Code).", turnFailed: "Claude Code si è fermato: {msg}", busy: "Claude Code sta ancora lavorando. Premi Esc o Ferma per fermarlo.",
  blocked: "Claude Note CLI tiene Claude Code lontano da {what}.", turnEdit: "Questa modifica cambierebbe la chat scritta nella nota.",
  cmdOpenPanel: "Apri il pannello della chat", cmdSendSelection: "Invia la selezione al pannello della chat", slashClear: "Inizia una nuova conversazione",
  setPanelHeading: "Pannello della chat", setReflectDefault: "Scrivi le nuove chat nella nota", setReflectDefaultDesc: "Lo stato iniziale dell’interruttore in una nuova chat. Si può cambiare in qualsiasi momento con l’interruttore del pannello.",
  setTellEdits: "Informa Claude Code delle risposte modificate", setTellEditsDesc: "Quando cambi una risposta precedente di Claude Code nella nota, il messaggio successivo lo dice e riporta il testo prima e dopo.",
  setTurnEdits: "Quando Claude Code modifica la chat scritta in una nota", setTurnEditsAsk: "Chiedi", setTurnEditsDeny: "Rifiuta", setTurnEditsAllow: "Consenti",
  setRebuildLimit: "Chat precedente reinviata quando manca la registrazione di Claude Code (caratteri)", setRebuildLimitDesc: "Per impostazione predefinita Claude Code elimina le registrazioni dopo 30 giorni. La chat conservata nella nota viene allora inviata come contesto, dalla più recente, fino a questa lunghezza.",
  setSendKey: "Invia con", setSendEnter: "Invio", setSendMod: "Ctrl/Cmd+Invio",
};

const JA: Catalog = {
  viewTitle: "チャット", viewTitleNote: "チャット · {note}", noteNone: "ノートなし", noteChip: "ノート：{note}", noteMenuActive: "アクティブなノートを使う", noteMenuNone: "ノートなし",
  reflectOn: "ノートに書いています", reflectOff: "ノートに書いていません", reflectTip: "クリックで、このチャットをノートに書くかどうかを切り替えます", reflectNeedsNote: "チャットを書くノートを選んでください。",
  permLabel: "権限モード", permDefault: "変更の前に確かめる", permAcceptEdits: "編集を受け入れる", permPlan: "計画だけ",
  menuMore: "その他", menuNew: "新しい会話", stop: "止める",
  placeholderEnter: "Claude Code へのメッセージ。/ でコマンド、@ でファイル、[[ でノート。Enter で送信、Shift+Enter で改行。",
  placeholderMod: "Claude Code へのメッセージ。/ でコマンド、@ でファイル、[[ でノート。Ctrl/Cmd+Enter で送信。",
  you: "あなた", agent: "Claude Code", working: "作業中…",
  activityTitle: "作業の記録（{list}）", activityPlain: "作業の記録", promptLabel: "指示", foldLabel: "分岐の前の続き",
  toolRead: "読む", toolEdit: "編集", toolWrite: "書く", toolBash: "実行", toolGrep: "検索", toolGlob: "一覧", toolWeb: "ウェブ", toolTask: "エージェント", toolOther: "その他",
  noticeToldEdits: "ターン {turns} の書き換えを Claude Code に伝えました。", noticeForked: "ターン {n} から分岐しました。", noticeRebuilt: "Claude Code 側の会話の記録が消えていたので、ノートの記録から会話を立て直しました。", noticeNoteGone: "ノートが見つからないため、このターンはノートに書いていません。", noticeReflectFailed: "ノートに書けませんでした：{msg}",
  forkQuestion: "ターン {n} の指示が書き換えられています。", forkFiles: "そのターン以降、Claude Code は {n} 件のファイルを書き換えています。ファイルは今のままです。", forkBtn: "ここから分岐する", continueBtn: "このまま続ける", cancelBtn: "やめる",
  noClaude: "Claude Code が見つかりません。設定（Claude Code モード）でパスを指定してください。", turnFailed: "Claude Code が止まりました：{msg}", busy: "Claude Code はまだ作業中です。止めるには Esc か「止める」を押してください。",
  blocked: "Claude Note CLI は、Claude Code を {what} に近づけません。", turnEdit: "この編集は、ノートに書いたチャットを書き換えます。",
  cmdOpenPanel: "チャットパネルを開く", cmdSendSelection: "選択範囲をチャットパネルに送る", slashClear: "新しい会話を始める",
  setPanelHeading: "チャットパネル", setReflectDefault: "新しいチャットをノートに書く", setReflectDefaultDesc: "新しいチャットでのスイッチの初めの状態です。パネルのスイッチで、いつでも切り替えられます。",
  setTellEdits: "回答の書き換えを Claude Code に伝える", setTellEditsDesc: "ノートで Claude Code の前の回答を書き換えると、次のメッセージでそのことと、書き換えの前後の文を伝えます。",
  setTurnEdits: "ノートに書いたチャットを Claude Code が編集するとき", setTurnEditsAsk: "確かめる", setTurnEditsDeny: "止める", setTurnEditsAllow: "許す",
  setRebuildLimit: "Claude Code の記録が消えていたときに送り直すチャットの量（文字）", setRebuildLimitDesc: "Claude Code は既定で30日後に記録を消します。そのときは、ノートに残っているチャットを、新しいものからこの長さまで、前提として送ります。",
  setSendKey: "送信のキー", setSendEnter: "Enter", setSendMod: "Ctrl/Cmd+Enter",
};

const KO: Catalog = {
  viewTitle: "채팅", viewTitleNote: "채팅 · {note}", noteNone: "노트 없음", noteChip: "노트: {note}", noteMenuActive: "활성 노트 사용", noteMenuNone: "노트 없음",
  reflectOn: "노트에 기록 중", reflectOff: "노트에 기록하지 않음", reflectTip: "이 채팅을 노트에 기록할지 클릭해서 바꿉니다", reflectNeedsNote: "채팅을 기록할 노트를 고르세요.",
  permLabel: "권한 모드", permDefault: "변경 전에 묻기", permAcceptEdits: "편집 수락", permPlan: "계획만",
  menuMore: "더 보기", menuNew: "새 대화", stop: "중지",
  placeholderEnter: "Claude Code에 보낼 메시지. / 명령, @ 파일, [[ 노트. Enter로 보내고 Shift+Enter로 줄을 바꿉니다.",
  placeholderMod: "Claude Code에 보낼 메시지. / 명령, @ 파일, [[ 노트. Ctrl/Cmd+Enter로 보냅니다.",
  you: "나", agent: "Claude Code", working: "작업 중…",
  activityTitle: "작업 기록({list})", activityPlain: "작업 기록", promptLabel: "지시", foldLabel: "분기 이전의 이어짐",
  toolRead: "읽기", toolEdit: "편집", toolWrite: "쓰기", toolBash: "실행", toolGrep: "검색", toolGlob: "목록", toolWeb: "웹", toolTask: "에이전트", toolOther: "기타",
  noticeToldEdits: "턴 {turns}에 대한 수정 사항을 Claude Code에 알렸습니다.", noticeForked: "턴 {n}에서 분기했습니다.", noticeRebuilt: "Claude Code의 이 대화 기록이 없어져서 노트의 기록으로 대화를 다시 시작했습니다.", noticeNoteGone: "노트를 찾을 수 없어 이 턴은 노트에 기록하지 않았습니다.", noticeReflectFailed: "노트에 기록하지 못했습니다: {msg}",
  forkQuestion: "턴 {n}의 지시를 바꾸셨습니다.", forkFiles: "그 턴부터 Claude Code가 파일 {n}개를 바꿨습니다. 파일은 지금 상태 그대로입니다.", forkBtn: "여기서 분기", continueBtn: "그대로 계속", cancelBtn: "취소",
  noClaude: "Claude Code를 찾을 수 없습니다. 설정(Claude Code 모드)에서 경로를 지정하세요.", turnFailed: "Claude Code가 멈췄습니다: {msg}", busy: "Claude Code가 아직 작업 중입니다. 멈추려면 Esc나 중지를 누르세요.",
  blocked: "Claude Note CLI는 Claude Code가 {what}에 접근하지 못하게 합니다.", turnEdit: "이 편집은 노트에 기록된 채팅을 바꿉니다.",
  cmdOpenPanel: "채팅 패널 열기", cmdSendSelection: "선택 영역을 채팅 패널로 보내기", slashClear: "새 대화 시작",
  setPanelHeading: "채팅 패널", setReflectDefault: "새 채팅을 노트에 기록", setReflectDefaultDesc: "새 채팅에서 스위치의 처음 상태입니다. 패널의 스위치로 언제든지 바꿀 수 있습니다.",
  setTellEdits: "수정한 답변을 Claude Code에 알리기", setTellEditsDesc: "노트에서 Claude Code의 이전 답변을 바꾸면, 다음 메시지에서 그 사실과 바꾸기 전후의 글을 알립니다.",
  setTurnEdits: "노트에 기록된 채팅을 Claude Code가 편집할 때", setTurnEditsAsk: "묻기", setTurnEditsDeny: "거부", setTurnEditsAllow: "허용",
  setRebuildLimit: "Claude Code의 기록이 없을 때 다시 보내는 이전 채팅(문자 수)", setRebuildLimitDesc: "Claude Code는 기본적으로 30일 뒤 기록을 지웁니다. 그때는 노트에 남은 채팅을 최신 것부터 이 길이까지 배경으로 보냅니다.",
  setSendKey: "보내기 키", setSendEnter: "Enter", setSendMod: "Ctrl/Cmd+Enter",
};

const PT_BR: Catalog = {
  viewTitle: "Chat", viewTitleNote: "Chat · {note}", noteNone: "Sem nota", noteChip: "Nota: {note}", noteMenuActive: "Usar a nota ativa", noteMenuNone: "Sem nota",
  reflectOn: "Escrevendo na nota", reflectOff: "Sem escrever na nota", reflectTip: "Clique para mudar se este chat é escrito na nota", reflectNeedsNote: "Escolha uma nota para escrever o chat nela.",
  permLabel: "Modo de permissão", permDefault: "Perguntar antes de mudanças", permAcceptEdits: "Aceitar edições", permPlan: "Só planejar",
  menuMore: "Mais", menuNew: "Nova conversa", stop: "Parar",
  placeholderEnter: "Mensagem para o Claude Code. / comandos, @ arquivos, [[ notas. Enter envia, Shift+Enter começa uma nova linha.",
  placeholderMod: "Mensagem para o Claude Code. / comandos, @ arquivos, [[ notas. Ctrl/Cmd+Enter envia.",
  you: "Você", agent: "Claude Code", working: "Trabalhando…",
  activityTitle: "Atividade ({list})", activityPlain: "Atividade", promptLabel: "Instrução", foldLabel: "Antes da ramificação",
  toolRead: "lidos", toolEdit: "editados", toolWrite: "escritos", toolBash: "executados", toolGrep: "buscados", toolGlob: "listados", toolWeb: "web", toolTask: "agentes", toolOther: "outros",
  noticeToldEdits: "O Claude Code foi informado das suas edições no turno {turns}.", noticeForked: "Ramificado a partir do turno {n}.", noticeRebuilt: "O registro desta conversa no Claude Code não existia mais, então ela foi retomada a partir da nota.", noticeNoteGone: "A nota não foi encontrada, então este turno não foi escrito nela.", noticeReflectFailed: "Não foi possível escrever na nota: {msg}",
  forkQuestion: "Você mudou sua instrução no turno {n}.", forkFiles: "A partir desse turno, o Claude Code mudou {n} arquivo(s). Eles ficam como estão agora.", forkBtn: "Ramificar daqui", continueBtn: "Continuar", cancelBtn: "Cancelar",
  noClaude: "O Claude Code não foi encontrado. Defina o caminho nas configurações (modo Claude Code).", turnFailed: "O Claude Code parou: {msg}", busy: "O Claude Code ainda está trabalhando. Pressione Esc ou Parar para pará-lo.",
  blocked: "O Claude Note CLI mantém o Claude Code longe de {what}.", turnEdit: "Esta edição mudaria o chat escrito na nota.",
  cmdOpenPanel: "Abrir o painel de chat", cmdSendSelection: "Enviar a seleção para o painel de chat", slashClear: "Começar uma nova conversa",
  setPanelHeading: "Painel de chat", setReflectDefault: "Escrever novos chats na nota", setReflectDefaultDesc: "O estado inicial do interruptor em um novo chat. Pode ser mudado a qualquer momento com o interruptor do painel.",
  setTellEdits: "Informar o Claude Code sobre respostas editadas", setTellEditsDesc: "Quando você muda uma resposta anterior do Claude Code na nota, a próxima mensagem avisa e mostra o texto de antes e de depois.",
  setTurnEdits: "Quando o Claude Code edita o chat escrito em uma nota", setTurnEditsAsk: "Perguntar", setTurnEditsDeny: "Recusar", setTurnEditsAllow: "Permitir",
  setRebuildLimit: "Chat anterior reenviado quando o registro do Claude Code sumiu (caracteres)", setRebuildLimitDesc: "Por padrão, o Claude Code apaga seus registros após 30 dias. Então o chat guardado na nota é enviado como contexto, do mais recente, até este tamanho.",
  setSendKey: "Enviar com", setSendEnter: "Enter", setSendMod: "Ctrl/Cmd+Enter",
};

const TR: Catalog = {
  viewTitle: "Sohbet", viewTitleNote: "Sohbet · {note}", noteNone: "Not yok", noteChip: "Not: {note}", noteMenuActive: "Etkin notu kullan", noteMenuNone: "Not yok",
  reflectOn: "Nota yazıyor", reflectOff: "Nota yazmıyor", reflectTip: "Bu sohbetin nota yazılıp yazılmayacağını değiştirmek için tıklayın", reflectNeedsNote: "Sohbeti yazmak için bir not seçin.",
  permLabel: "İzin modu", permDefault: "Değişiklikten önce sor", permAcceptEdits: "Düzenlemeleri kabul et", permPlan: "Yalnızca planla",
  menuMore: "Diğer", menuNew: "Yeni konuşma", stop: "Durdur",
  placeholderEnter: "Claude Code'a mesaj. / komutlar, @ dosyalar, [[ notlar. Enter gönderir, Shift+Enter yeni satıra geçer.",
  placeholderMod: "Claude Code'a mesaj. / komutlar, @ dosyalar, [[ notlar. Ctrl/Cmd+Enter gönderir.",
  you: "Siz", agent: "Claude Code", working: "Çalışıyor…",
  activityTitle: "Etkinlik ({list})", activityPlain: "Etkinlik", promptLabel: "Talimat", foldLabel: "Dallanmadan önceki devam",
  toolRead: "okundu", toolEdit: "düzenlendi", toolWrite: "yazıldı", toolBash: "çalıştırıldı", toolGrep: "arandı", toolGlob: "listelendi", toolWeb: "web", toolTask: "ajanlar", toolOther: "diğer",
  noticeToldEdits: "{turns}. turdaki düzenlemeleriniz Claude Code'a bildirildi.", noticeForked: "{n}. turdan dallanıldı.", noticeRebuilt: "Claude Code'daki bu konuşmanın kaydı yoktu, bu yüzden konuşma nottan yeniden başlatıldı.", noticeNoteGone: "Not bulunamadı, bu tur nota yazılmadı.", noticeReflectFailed: "Nota yazılamadı: {msg}",
  forkQuestion: "{n}. turdaki talimatınızı değiştirdiniz.", forkFiles: "O turdan beri Claude Code {n} dosyayı değiştirdi. Dosyalar şimdiki halleriyle kalır.", forkBtn: "Buradan dallan", continueBtn: "Devam et", cancelBtn: "İptal",
  noClaude: "Claude Code bulunamadı. Yolunu ayarlarda belirtin (Claude Code modu).", turnFailed: "Claude Code durdu: {msg}", busy: "Claude Code hâlâ çalışıyor. Durdurmak için Esc'ye ya da Durdur'a basın.",
  blocked: "Claude Note CLI, Claude Code'u {what} uzak tutar.", turnEdit: "Bu düzenleme nota yazılmış sohbeti değiştirir.",
  cmdOpenPanel: "Sohbet panelini aç", cmdSendSelection: "Seçimi sohbet paneline gönder", slashClear: "Yeni bir konuşma başlat",
  setPanelHeading: "Sohbet paneli", setReflectDefault: "Yeni sohbetleri nota yaz", setReflectDefaultDesc: "Yeni bir sohbette anahtarın başlangıç durumu. Paneldeki anahtarla istediğiniz zaman değiştirilebilir.",
  setTellEdits: "Düzenlenen yanıtları Claude Code'a bildir", setTellEditsDesc: "Notta Claude Code'un önceki bir yanıtını değiştirdiğinizde, sonraki mesaj bunu söyler ve önceki ile sonraki metni verir.",
  setTurnEdits: "Claude Code bir nota yazılmış sohbeti düzenlediğinde", setTurnEditsAsk: "Sor", setTurnEditsDeny: "Reddet", setTurnEditsAllow: "İzin ver",
  setRebuildLimit: "Claude Code'un kaydı yoksa yeniden gönderilen önceki sohbet (karakter)", setRebuildLimitDesc: "Claude Code varsayılan olarak kayıtlarını 30 gün sonra siler. O zaman notta kalan sohbet, en yeniden başlayarak bu uzunluğa kadar arka plan olarak gönderilir.",
  setSendKey: "Gönderme tuşu", setSendEnter: "Enter", setSendMod: "Ctrl/Cmd+Enter",
};

const UK: Catalog = {
  viewTitle: "Чат", viewTitleNote: "Чат · {note}", noteNone: "Без нотатки", noteChip: "Нотатка: {note}", noteMenuActive: "Використати активну нотатку", noteMenuNone: "Без нотатки",
  reflectOn: "Записує в нотатку", reflectOff: "Не записує в нотатку", reflectTip: "Клацніть, щоб змінити, чи записується цей чат у нотатку", reflectNeedsNote: "Виберіть нотатку, щоб записувати в неї чат.",
  permLabel: "Режим дозволів", permDefault: "Питати перед змінами", permAcceptEdits: "Приймати правки", permPlan: "Лише планувати",
  menuMore: "Більше", menuNew: "Нова розмова", stop: "Зупинити",
  placeholderEnter: "Повідомлення для Claude Code. / команди, @ файли, [[ нотатки. Enter надсилає, Shift+Enter починає новий рядок.",
  placeholderMod: "Повідомлення для Claude Code. / команди, @ файли, [[ нотатки. Ctrl/Cmd+Enter надсилає.",
  you: "Ви", agent: "Claude Code", working: "Працює…",
  activityTitle: "Дії ({list})", activityPlain: "Дії", promptLabel: "Інструкція", foldLabel: "До розгалуження",
  toolRead: "прочитано", toolEdit: "змінено", toolWrite: "записано", toolBash: "виконано", toolGrep: "знайдено", toolGlob: "перелічено", toolWeb: "веб", toolTask: "агенти", toolOther: "інше",
  noticeToldEdits: "Claude Code повідомлено про ваші зміни в кроці {turns}.", noticeForked: "Розгалужено з кроку {n}.", noticeRebuilt: "Запису цієї розмови в Claude Code вже не було, тому розмову розпочато знову з нотатки.", noticeNoteGone: "Нотатку не знайдено, тому цей крок у неї не записано.", noticeReflectFailed: "Не вдалося записати в нотатку: {msg}",
  forkQuestion: "Ви змінили інструкцію в кроці {n}.", forkFiles: "Починаючи з того кроку, Claude Code змінив файлів: {n}. Вони залишаються такими, як зараз.", forkBtn: "Розгалузити звідси", continueBtn: "Продовжити", cancelBtn: "Скасувати",
  noClaude: "Claude Code не знайдено. Укажіть шлях у налаштуваннях (режим Claude Code).", turnFailed: "Claude Code зупинився: {msg}", busy: "Claude Code ще працює. Натисніть Esc або «Зупинити», щоб зупинити.",
  blocked: "Claude Note CLI не підпускає Claude Code до {what}.", turnEdit: "Ця правка змінила б чат, записаний у нотатку.",
  cmdOpenPanel: "Відкрити панель чату", cmdSendSelection: "Надіслати виділене в панель чату", slashClear: "Почати нову розмову",
  setPanelHeading: "Панель чату", setReflectDefault: "Записувати нові чати в нотатку", setReflectDefaultDesc: "Початковий стан перемикача в новому чаті. Його можна будь-коли змінити перемикачем у панелі.",
  setTellEdits: "Повідомляти Claude Code про змінені відповіді", setTellEditsDesc: "Коли ви змінюєте попередню відповідь Claude Code у нотатці, наступне повідомлення каже про це й наводить текст до і після.",
  setTurnEdits: "Коли Claude Code змінює чат, записаний у нотатку", setTurnEditsAsk: "Питати", setTurnEditsDeny: "Відмовляти", setTurnEditsAllow: "Дозволяти",
  setRebuildLimit: "Попередній чат, що надсилається знову, коли запису Claude Code немає (символи)", setRebuildLimitDesc: "Типово Claude Code видаляє записи через 30 днів. Тоді чат, збережений у нотатці, надсилається як контекст, від найновішого, до цієї довжини.",
  setSendKey: "Надсилати клавішею", setSendEnter: "Enter", setSendMod: "Ctrl/Cmd+Enter",
};

const VI: Catalog = {
  viewTitle: "Trò chuyện", viewTitleNote: "Trò chuyện · {note}", noteNone: "Không có ghi chú", noteChip: "Ghi chú: {note}", noteMenuActive: "Dùng ghi chú đang mở", noteMenuNone: "Không có ghi chú",
  reflectOn: "Đang ghi vào ghi chú", reflectOff: "Không ghi vào ghi chú", reflectTip: "Bấm để chọn có ghi cuộc trò chuyện này vào ghi chú hay không", reflectNeedsNote: "Hãy chọn một ghi chú để ghi cuộc trò chuyện vào.",
  permLabel: "Chế độ quyền", permDefault: "Hỏi trước khi thay đổi", permAcceptEdits: "Chấp nhận chỉnh sửa", permPlan: "Chỉ lập kế hoạch",
  menuMore: "Thêm", menuNew: "Cuộc trò chuyện mới", stop: "Dừng",
  placeholderEnter: "Tin nhắn cho Claude Code. / lệnh, @ tệp, [[ ghi chú. Enter để gửi, Shift+Enter để xuống dòng.",
  placeholderMod: "Tin nhắn cho Claude Code. / lệnh, @ tệp, [[ ghi chú. Ctrl/Cmd+Enter để gửi.",
  you: "Bạn", agent: "Claude Code", working: "Đang làm…",
  activityTitle: "Hoạt động ({list})", activityPlain: "Hoạt động", promptLabel: "Chỉ dẫn", foldLabel: "Trước khi rẽ nhánh",
  toolRead: "đọc", toolEdit: "sửa", toolWrite: "ghi", toolBash: "chạy", toolGrep: "tìm", toolGlob: "liệt kê", toolWeb: "web", toolTask: "tác tử", toolOther: "khác",
  noticeToldEdits: "Đã báo cho Claude Code về chỉnh sửa của bạn ở lượt {turns}.", noticeForked: "Đã rẽ nhánh từ lượt {n}.", noticeRebuilt: "Bản ghi của cuộc trò chuyện này ở Claude Code không còn, nên đã bắt đầu lại từ ghi chú.", noticeNoteGone: "Không tìm thấy ghi chú, nên lượt này chưa được ghi vào.", noticeReflectFailed: "Không ghi được vào ghi chú: {msg}",
  forkQuestion: "Bạn đã thay đổi chỉ dẫn ở lượt {n}.", forkFiles: "Từ lượt đó, Claude Code đã thay đổi {n} tệp. Các tệp vẫn giữ như hiện tại.", forkBtn: "Rẽ nhánh từ đây", continueBtn: "Tiếp tục", cancelBtn: "Hủy",
  noClaude: "Không tìm thấy Claude Code. Hãy đặt đường dẫn trong phần cài đặt (chế độ Claude Code).", turnFailed: "Claude Code đã dừng: {msg}", busy: "Claude Code vẫn đang làm. Nhấn Esc hoặc Dừng để dừng lại.",
  blocked: "Claude Note CLI giữ Claude Code tránh xa {what}.", turnEdit: "Chỉnh sửa này sẽ thay đổi cuộc trò chuyện đã ghi trong ghi chú.",
  cmdOpenPanel: "Mở bảng trò chuyện", cmdSendSelection: "Gửi phần đã chọn tới bảng trò chuyện", slashClear: "Bắt đầu cuộc trò chuyện mới",
  setPanelHeading: "Bảng trò chuyện", setReflectDefault: "Ghi các cuộc trò chuyện mới vào ghi chú", setReflectDefaultDesc: "Trạng thái ban đầu của công tắc trong một cuộc trò chuyện mới. Có thể đổi bất cứ lúc nào bằng công tắc trong bảng.",
  setTellEdits: "Báo cho Claude Code về câu trả lời đã sửa", setTellEditsDesc: "Khi bạn sửa một câu trả lời trước của Claude Code trong ghi chú, tin nhắn tiếp theo sẽ nói điều đó và đưa văn bản trước và sau.",
  setTurnEdits: "Khi Claude Code sửa cuộc trò chuyện đã ghi trong ghi chú", setTurnEditsAsk: "Hỏi", setTurnEditsDeny: "Từ chối", setTurnEditsAllow: "Cho phép",
  setRebuildLimit: "Cuộc trò chuyện trước được gửi lại khi bản ghi của Claude Code không còn (ký tự)", setRebuildLimitDesc: "Theo mặc định, Claude Code xóa bản ghi sau 30 ngày. Khi đó cuộc trò chuyện lưu trong ghi chú được gửi làm bối cảnh, mới nhất trước, tới độ dài này.",
  setSendKey: "Gửi bằng", setSendEnter: "Enter", setSendMod: "Ctrl/Cmd+Enter",
};

const ZH_HANS: Catalog = {
  viewTitle: "对话", viewTitleNote: "对话 · {note}", noteNone: "无笔记", noteChip: "笔记：{note}", noteMenuActive: "使用当前笔记", noteMenuNone: "无笔记",
  reflectOn: "正在写入笔记", reflectOff: "未写入笔记", reflectTip: "点击切换是否将此对话写入笔记", reflectNeedsNote: "请选择要写入对话的笔记。",
  permLabel: "权限模式", permDefault: "更改前询问", permAcceptEdits: "接受编辑", permPlan: "仅规划",
  menuMore: "更多", menuNew: "新对话", stop: "停止",
  placeholderEnter: "发给 Claude Code 的消息。/ 命令，@ 文件，[[ 笔记。Enter 发送，Shift+Enter 换行。",
  placeholderMod: "发给 Claude Code 的消息。/ 命令，@ 文件，[[ 笔记。Ctrl/Cmd+Enter 发送。",
  you: "你", agent: "Claude Code", working: "工作中…",
  activityTitle: "操作记录（{list}）", activityPlain: "操作记录", promptLabel: "指令", foldLabel: "分支前的后续",
  toolRead: "读取", toolEdit: "编辑", toolWrite: "写入", toolBash: "执行", toolGrep: "搜索", toolGlob: "列出", toolWeb: "网页", toolTask: "代理", toolOther: "其他",
  noticeToldEdits: "已将你对第 {turns} 轮的修改告知 Claude Code。", noticeForked: "已从第 {n} 轮分支。", noticeRebuilt: "Claude Code 中此对话的记录已不存在，因此已根据笔记重新开始对话。", noticeNoteGone: "找不到笔记，因此这一轮未写入笔记。", noticeReflectFailed: "无法写入笔记：{msg}",
  forkQuestion: "你修改了第 {n} 轮的指令。", forkFiles: "从那一轮起，Claude Code 修改了 {n} 个文件。文件保持现状。", forkBtn: "从这里分支", continueBtn: "继续", cancelBtn: "取消",
  noClaude: "找不到 Claude Code。请在设置（Claude Code 模式）中指定路径。", turnFailed: "Claude Code 已停止：{msg}", busy: "Claude Code 仍在工作。按 Esc 或“停止”可停止它。",
  blocked: "Claude Note CLI 不让 Claude Code 接触 {what}。", turnEdit: "此编辑会更改写入笔记的对话。",
  cmdOpenPanel: "打开对话面板", cmdSendSelection: "将所选内容发送到对话面板", slashClear: "开始新对话",
  setPanelHeading: "对话面板", setReflectDefault: "将新对话写入笔记", setReflectDefaultDesc: "新对话中开关的初始状态。可随时用面板中的开关更改。",
  setTellEdits: "将修改过的回答告知 Claude Code", setTellEditsDesc: "当你在笔记中修改 Claude Code 之前的回答时，下一条消息会说明这一点，并给出修改前后的文本。",
  setTurnEdits: "当 Claude Code 编辑写入笔记的对话时", setTurnEditsAsk: "询问", setTurnEditsDeny: "拒绝", setTurnEditsAllow: "允许",
  setRebuildLimit: "Claude Code 的记录不存在时重新发送的先前对话（字符）", setRebuildLimitDesc: "Claude Code 默认在 30 天后删除记录。此时会将笔记中保存的对话，从最新的开始，按此长度作为背景发送。",
  setSendKey: "发送键", setSendEnter: "Enter", setSendMod: "Ctrl/Cmd+Enter",
};

const ZH_HANT: Catalog = {
  viewTitle: "對話", viewTitleNote: "對話 · {note}", noteNone: "無筆記", noteChip: "筆記：{note}", noteMenuActive: "使用目前的筆記", noteMenuNone: "無筆記",
  reflectOn: "正在寫入筆記", reflectOff: "未寫入筆記", reflectTip: "點擊切換是否將此對話寫入筆記", reflectNeedsNote: "請選擇要寫入對話的筆記。",
  permLabel: "權限模式", permDefault: "變更前詢問", permAcceptEdits: "接受編輯", permPlan: "僅規劃",
  menuMore: "更多", menuNew: "新對話", stop: "停止",
  placeholderEnter: "給 Claude Code 的訊息。/ 指令，@ 檔案，[[ 筆記。Enter 送出，Shift+Enter 換行。",
  placeholderMod: "給 Claude Code 的訊息。/ 指令，@ 檔案，[[ 筆記。Ctrl/Cmd+Enter 送出。",
  you: "你", agent: "Claude Code", working: "工作中…",
  activityTitle: "操作紀錄（{list}）", activityPlain: "操作紀錄", promptLabel: "指示", foldLabel: "分支前的後續",
  toolRead: "讀取", toolEdit: "編輯", toolWrite: "寫入", toolBash: "執行", toolGrep: "搜尋", toolGlob: "列出", toolWeb: "網頁", toolTask: "代理", toolOther: "其他",
  noticeToldEdits: "已將你對第 {turns} 輪的修改告知 Claude Code。", noticeForked: "已從第 {n} 輪分支。", noticeRebuilt: "Claude Code 中此對話的紀錄已不存在，因此已根據筆記重新開始對話。", noticeNoteGone: "找不到筆記，因此這一輪未寫入筆記。", noticeReflectFailed: "無法寫入筆記：{msg}",
  forkQuestion: "你修改了第 {n} 輪的指示。", forkFiles: "從那一輪起，Claude Code 修改了 {n} 個檔案。檔案保持現狀。", forkBtn: "從這裡分支", continueBtn: "繼續", cancelBtn: "取消",
  noClaude: "找不到 Claude Code。請在設定（Claude Code 模式）中指定路徑。", turnFailed: "Claude Code 已停止：{msg}", busy: "Claude Code 仍在工作。按 Esc 或「停止」可停止它。",
  blocked: "Claude Note CLI 不讓 Claude Code 接觸 {what}。", turnEdit: "此編輯會變更寫入筆記的對話。",
  cmdOpenPanel: "開啟對話面板", cmdSendSelection: "將所選內容傳送到對話面板", slashClear: "開始新對話",
  setPanelHeading: "對話面板", setReflectDefault: "將新對話寫入筆記", setReflectDefaultDesc: "新對話中開關的初始狀態。可隨時用面板中的開關變更。",
  setTellEdits: "將修改過的回答告知 Claude Code", setTellEditsDesc: "當你在筆記中修改 Claude Code 先前的回答時，下一則訊息會說明此事，並提供修改前後的文字。",
  setTurnEdits: "當 Claude Code 編輯寫入筆記的對話時", setTurnEditsAsk: "詢問", setTurnEditsDeny: "拒絕", setTurnEditsAllow: "允許",
  setRebuildLimit: "Claude Code 的紀錄不存在時重新傳送的先前對話（字元）", setRebuildLimitDesc: "Claude Code 預設在 30 天後刪除紀錄。此時會將筆記中保存的對話，從最新的開始，依此長度作為背景傳送。",
  setSendKey: "送出鍵", setSendEnter: "Enter", setSendMod: "Ctrl/Cmd+Enter",
};

const CATALOGS: Record<Lang, Catalog> = { en: EN, de: DE, es: ES, fr: FR, id: ID, it: IT, ja: JA, ko: KO, "pt-BR": PT_BR, tr: TR, uk: UK, vi: VI, "zh-Hans": ZH_HANS, "zh-Hant": ZH_HANT };

/** BCP 47 tags for dates and times, per catalogue; English uses the US form unless Obsidian is set to English (GB). */
const LOCALES: Record<Lang, string> = { en: "en-US", de: "de-DE", es: "es-ES", fr: "fr-FR", id: "id-ID", it: "it-IT", ja: "ja-JP", ko: "ko-KR", "pt-BR": "pt-BR", tr: "tr-TR", uk: "uk-UA", vi: "vi-VN", "zh-Hans": "zh-CN", "zh-Hant": "zh-TW" };

let current: Lang = "en";
let british = false;

export function setPanelLang(obsidianLang: unknown): Lang {
  current = langOf(obsidianLang);
  british = /^en-gb(-|$)/.test((typeof obsidianLang === "string" ? obsidianLang : "").toLowerCase().replace(/_/g, "-"));
  return current;
}

/** The catalogue in use (for strings kept outside this file). */
export function panelLang(): Lang {
  return current;
}

export function pt(key: PanelKey, vars: Record<string, string | number> = {}): string {
  const s = CATALOGS[current]?.[key] ?? EN[key];
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** The locale used for dates and times: en-GB when Obsidian is set to English (GB). */
export function panelLocale(): string {
  return current === "en" && british ? "en-GB" : LOCALES[current];
}

/** A date and time as shown in the panel (UK style with English (GB): 30/11/2026, 14:05). */
export function formatStamp(d: Date, withDate = true): string {
  const o: Intl.DateTimeFormatOptions = withDate ? { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" } : { hour: "2-digit", minute: "2-digit" };
  return new Intl.DateTimeFormat(panelLocale(), o).format(d);
}

/** The activity title for counts of tool names (e.g. "Activity (read 2, edited 1)"). */
export function activityTitle(counts: Record<string, number>): string {
  const verb: Record<string, PanelKey> = { Read: "toolRead", Edit: "toolEdit", MultiEdit: "toolEdit", NotebookEdit: "toolEdit", Write: "toolWrite", Bash: "toolBash", Grep: "toolGrep", Glob: "toolGlob", WebFetch: "toolWeb", WebSearch: "toolWeb", Task: "toolTask", Agent: "toolTask" };
  const merged = new Map<string, number>();
  for (const [tool, n] of Object.entries(counts)) {
    const label = pt(verb[tool] ?? "toolOther");
    merged.set(label, (merged.get(label) ?? 0) + n);
  }
  if (merged.size === 0) return pt("activityPlain");
  const sep = current === "ja" || current.startsWith("zh") ? "、" : ", ";
  return pt("activityTitle", { list: [...merged].map(([l, n]) => `${l} ${n}`).join(sep) });
}

/** For the tests: every catalogue has every key, with the same placeholders. */
export function panelCatalogProblems(): string[] {
  const out: string[] = [];
  const keys = Object.keys(EN) as PanelKey[];
  for (const [lang, cat] of Object.entries(CATALOGS)) {
    for (const k of keys) {
      if (typeof cat[k] !== "string" || cat[k] === "") out.push(`${lang}: missing ${k}`);
      const want = (EN[k].match(/\{\w+\}/g) ?? []).sort().join();
      const got = (cat[k]?.match(/\{\w+\}/g) ?? []).sort().join();
      if (want !== got) out.push(`${lang}: ${k} placeholders ${got} ≠ ${want}`);
    }
    for (const k of Object.keys(cat)) if (!(k in EN)) out.push(`${lang}: extra ${k}`);
  }
  if (Object.keys(CATALOGS).length !== 14) out.push(`expected 14 catalogues, found ${Object.keys(CATALOGS).length}`);
  return out;
}
