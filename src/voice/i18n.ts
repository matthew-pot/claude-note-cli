/**
 * Voice input's strings, in the same 14 languages as the chat panel (src/panel/i18n.ts). Any other
 * Obsidian language shows English. Translations are from English and have not been checked by native
 * speakers.
 */
import { langOf, type Lang } from "../modes/codex/i18n";

const EN = {
  micStart: "Voice input",
  micStop: "Stop and transcribe",
  micRecording: "● Recording {time}",
  micTranscribing: "Transcribing…",
  micHint: "Click again or press the same key to stop. Esc cancels.",
  cmdVoicePanel: "Voice input into the chat panel (start or stop)",
  cmdVoiceNote: "Voice input into the note at the cursor (start or stop)",
  cmdVoiceCancel: "Cancel voice input",
  voiceOff: "Voice input is off. Choose a speech-to-text service in the settings (Voice input).",
  voiceNoUrl: "Set the address of your speech-to-text server in the settings (Voice input).",
  voiceNoKey: "Save the service's API key in Obsidian's secret storage and choose it in the settings (Voice input).",
  micDenied: "Obsidian may not use the microphone. Allow it in your system's privacy settings, then restart Obsidian.",
  micNoDevice: "No microphone was found.",
  micUnsupported: "Recording is not available here.",
  micOther: "The microphone could not be opened: {msg}",
  voiceFailed: "Speech to text failed: {msg}",
  voiceFailedPartial: "Speech to text failed part way: {msg} The text recognised until then was put in.",
  voiceMax: "The recording reached its time limit and was stopped.",
  voiceNothing: "Nothing was recognised.",
  voiceNoEditor: "Open a note and place the cursor where the text should go.",
  setVoiceHeading: "Voice input",
  setVoiceProvider: "Speech-to-text service",
  setVoiceProviderDesc: "Your recording is sent to this service to be turned into text. Off: nothing is recorded or sent.",
  setVoiceOff: "Off",
  setVoiceCustom: "Your own server (OpenAI-compatible)",
  setVoiceUrl: "Server address",
  setVoiceUrlDesc: "The API's base, e.g. http://127.0.0.1:8000/v1. Servers that offer /audio/transcriptions work: speaches, LocalAI, vLLM, whisper.cpp's server with --inference-path.",
  setVoiceModel: "Model",
  setVoiceModelDesc: "Empty: {model}.",
  setVoiceKey: "API key",
  setVoiceKeyDesc: "Kept in Obsidian's secret storage, not in the plugin's settings. Not needed for a server of your own without a key.",
  setVoiceLang: "Language",
  setVoiceLangObsidian: "Obsidian's language",
  setVoiceLangAuto: "Detect",
  setVoiceVocab: "Words to expect",
  setVoiceVocabDesc: "Names and terms, separated by commas, to help the service spell them.",
  setVoiceMax: "Longest recording (minutes)",
  setVoiceSendAfter: "Send at once in the chat panel",
  setVoiceSendAfterDesc: "Off: the text is put in the input, so it can be checked before sending.",
};

export type VoiceKey = keyof typeof EN;
type Catalog = Record<VoiceKey, string>;

const DE: Catalog = {
  micStart: "Spracheingabe", micStop: "Beenden und umwandeln", micRecording: "● Aufnahme {time}", micTranscribing: "Wird umgewandelt …", micHint: "Zum Beenden erneut klicken oder dieselbe Taste drücken. Esc bricht ab.",
  cmdVoicePanel: "Spracheingabe in den Chatbereich (starten oder beenden)", cmdVoiceNote: "Spracheingabe in die Notiz an der Cursorposition (starten oder beenden)", cmdVoiceCancel: "Spracheingabe abbrechen",
  voiceOff: "Die Spracheingabe ist aus. Wählen Sie in den Einstellungen (Spracheingabe) einen Dienst für Sprache zu Text.", voiceNoUrl: "Legen Sie in den Einstellungen (Spracheingabe) die Adresse Ihres Servers für Sprache zu Text fest.", voiceNoKey: "Speichern Sie den API-Schlüssel des Dienstes im Secret-Speicher von Obsidian und wählen Sie ihn in den Einstellungen (Spracheingabe).",
  micDenied: "Obsidian darf das Mikrofon nicht verwenden. Erlauben Sie es in den Datenschutzeinstellungen Ihres Systems und starten Sie Obsidian neu.", micNoDevice: "Es wurde kein Mikrofon gefunden.", micUnsupported: "Aufnehmen ist hier nicht möglich.", micOther: "Das Mikrofon konnte nicht geöffnet werden: {msg}",
  voiceFailed: "Die Umwandlung in Text ist fehlgeschlagen: {msg}", voiceFailedPartial: "Die Umwandlung in Text ist unterwegs fehlgeschlagen: {msg} Der bis dahin erkannte Text wurde eingefügt.", voiceMax: "Die Aufnahme hat ihre Höchstdauer erreicht und wurde beendet.", voiceNothing: "Es wurde nichts erkannt.", voiceNoEditor: "Öffnen Sie eine Notiz und setzen Sie den Cursor dorthin, wo der Text hin soll.",
  setVoiceHeading: "Spracheingabe", setVoiceProvider: "Dienst für Sprache zu Text", setVoiceProviderDesc: "Ihre Aufnahme wird an diesen Dienst gesendet und in Text umgewandelt. Aus: Es wird nichts aufgenommen oder gesendet.", setVoiceOff: "Aus", setVoiceCustom: "Eigener Server (OpenAI-kompatibel)",
  setVoiceUrl: "Serveradresse", setVoiceUrlDesc: "Die Basis der API, z. B. http://127.0.0.1:8000/v1. Server mit /audio/transcriptions funktionieren: speaches, LocalAI, vLLM, der Server von whisper.cpp mit --inference-path.",
  setVoiceModel: "Modell", setVoiceModelDesc: "Leer: {model}.", setVoiceKey: "API-Schlüssel", setVoiceKeyDesc: "Wird im Secret-Speicher von Obsidian gehalten, nicht in den Einstellungen des Plugins. Für einen eigenen Server ohne Schlüssel nicht nötig.",
  setVoiceLang: "Sprache", setVoiceLangObsidian: "Sprache von Obsidian", setVoiceLangAuto: "Erkennen", setVoiceVocab: "Erwartete Wörter", setVoiceVocabDesc: "Namen und Begriffe, durch Kommas getrennt, damit der Dienst sie richtig schreibt.",
  setVoiceMax: "Längste Aufnahme (Minuten)", setVoiceSendAfter: "Im Chatbereich sofort senden", setVoiceSendAfterDesc: "Aus: Der Text kommt ins Eingabefeld und kann vor dem Senden geprüft werden.",
};

const ES: Catalog = {
  micStart: "Entrada de voz", micStop: "Detener y transcribir", micRecording: "● Grabando {time}", micTranscribing: "Transcribiendo…", micHint: "Haga clic otra vez o pulse la misma tecla para detener. Esc cancela.",
  cmdVoicePanel: "Entrada de voz en el panel de chat (iniciar o detener)", cmdVoiceNote: "Entrada de voz en la nota, en el cursor (iniciar o detener)", cmdVoiceCancel: "Cancelar la entrada de voz",
  voiceOff: "La entrada de voz está desactivada. Elija un servicio de voz a texto en los ajustes (Entrada de voz).", voiceNoUrl: "Indique la dirección de su servidor de voz a texto en los ajustes (Entrada de voz).", voiceNoKey: "Guarde la clave de API del servicio en el almacén de secretos de Obsidian y elíjala en los ajustes (Entrada de voz).",
  micDenied: "Obsidian no puede usar el micrófono. Permítalo en los ajustes de privacidad del sistema y reinicie Obsidian.", micNoDevice: "No se encontró ningún micrófono.", micUnsupported: "Aquí no se puede grabar.", micOther: "No se pudo abrir el micrófono: {msg}",
  voiceFailed: "Falló la conversión de voz a texto: {msg}", voiceFailedPartial: "La conversión de voz a texto falló a mitad: {msg} Se insertó el texto reconocido hasta entonces.", voiceMax: "La grabación llegó a su límite de tiempo y se detuvo.", voiceNothing: "No se reconoció nada.", voiceNoEditor: "Abra una nota y ponga el cursor donde debe ir el texto.",
  setVoiceHeading: "Entrada de voz", setVoiceProvider: "Servicio de voz a texto", setVoiceProviderDesc: "La grabación se envía a este servicio para convertirla en texto. Desactivado: no se graba ni se envía nada.", setVoiceOff: "Desactivado", setVoiceCustom: "Servidor propio (compatible con OpenAI)",
  setVoiceUrl: "Dirección del servidor", setVoiceUrlDesc: "La base de la API, p. ej. http://127.0.0.1:8000/v1. Sirven los servidores con /audio/transcriptions: speaches, LocalAI, vLLM, el servidor de whisper.cpp con --inference-path.",
  setVoiceModel: "Modelo", setVoiceModelDesc: "Vacío: {model}.", setVoiceKey: "Clave de API", setVoiceKeyDesc: "Se guarda en el almacén de secretos de Obsidian, no en los ajustes del plugin. No hace falta para un servidor propio sin clave.",
  setVoiceLang: "Idioma", setVoiceLangObsidian: "El idioma de Obsidian", setVoiceLangAuto: "Detectar", setVoiceVocab: "Palabras esperadas", setVoiceVocabDesc: "Nombres y términos, separados por comas, para que el servicio los escriba bien.",
  setVoiceMax: "Grabación más larga (minutos)", setVoiceSendAfter: "Enviar al momento en el panel de chat", setVoiceSendAfterDesc: "Desactivado: el texto queda en el cuadro de entrada para revisarlo antes de enviar.",
};

const FR: Catalog = {
  micStart: "Saisie vocale", micStop: "Arrêter et transcrire", micRecording: "● Enregistrement {time}", micTranscribing: "Transcription…", micHint: "Cliquez à nouveau ou appuyez sur la même touche pour arrêter. Échap annule.",
  cmdVoicePanel: "Saisie vocale dans le panneau de chat (démarrer ou arrêter)", cmdVoiceNote: "Saisie vocale dans la note, au curseur (démarrer ou arrêter)", cmdVoiceCancel: "Annuler la saisie vocale",
  voiceOff: "La saisie vocale est désactivée. Choisissez un service de transcription dans les réglages (Saisie vocale).", voiceNoUrl: "Indiquez l’adresse de votre serveur de transcription dans les réglages (Saisie vocale).", voiceNoKey: "Enregistrez la clé d’API du service dans le stockage de secrets d’Obsidian et choisissez-la dans les réglages (Saisie vocale).",
  micDenied: "Obsidian n’a pas le droit d’utiliser le micro. Autorisez-le dans les réglages de confidentialité du système, puis redémarrez Obsidian.", micNoDevice: "Aucun micro n’a été trouvé.", micUnsupported: "L’enregistrement n’est pas possible ici.", micOther: "Impossible d’ouvrir le micro : {msg}",
  voiceFailed: "La transcription a échoué : {msg}", voiceFailedPartial: "La transcription a échoué en cours de route : {msg} Le texte reconnu jusque-là a été inséré.", voiceMax: "L’enregistrement a atteint sa durée maximale et a été arrêté.", voiceNothing: "Rien n’a été reconnu.", voiceNoEditor: "Ouvrez une note et placez le curseur là où le texte doit aller.",
  setVoiceHeading: "Saisie vocale", setVoiceProvider: "Service de transcription", setVoiceProviderDesc: "Votre enregistrement est envoyé à ce service pour être transformé en texte. Désactivé : rien n’est enregistré ni envoyé.", setVoiceOff: "Désactivé", setVoiceCustom: "Votre propre serveur (compatible OpenAI)",
  setVoiceUrl: "Adresse du serveur", setVoiceUrlDesc: "La base de l’API, par ex. http://127.0.0.1:8000/v1. Les serveurs qui offrent /audio/transcriptions conviennent : speaches, LocalAI, vLLM, le serveur de whisper.cpp avec --inference-path.",
  setVoiceModel: "Modèle", setVoiceModelDesc: "Vide : {model}.", setVoiceKey: "Clé d’API", setVoiceKeyDesc: "Conservée dans le stockage de secrets d’Obsidian, pas dans les réglages du plugin. Inutile pour votre propre serveur sans clé.",
  setVoiceLang: "Langue", setVoiceLangObsidian: "La langue d’Obsidian", setVoiceLangAuto: "Détecter", setVoiceVocab: "Mots attendus", setVoiceVocabDesc: "Noms et termes, séparés par des virgules, pour que le service les écrive correctement.",
  setVoiceMax: "Enregistrement le plus long (minutes)", setVoiceSendAfter: "Envoyer tout de suite dans le panneau de chat", setVoiceSendAfterDesc: "Désactivé : le texte est placé dans la zone de saisie pour être vérifié avant l’envoi.",
};

const ID: Catalog = {
  micStart: "Input suara", micStop: "Berhenti dan tulis", micRecording: "● Merekam {time}", micTranscribing: "Menulis teks…", micHint: "Klik lagi atau tekan tombol yang sama untuk berhenti. Esc membatalkan.",
  cmdVoicePanel: "Input suara ke panel obrolan (mulai atau berhenti)", cmdVoiceNote: "Input suara ke catatan di posisi kursor (mulai atau berhenti)", cmdVoiceCancel: "Batalkan input suara",
  voiceOff: "Input suara mati. Pilih layanan suara ke teks di pengaturan (Input suara).", voiceNoUrl: "Atur alamat server suara ke teks Anda di pengaturan (Input suara).", voiceNoKey: "Simpan kunci API layanan di penyimpanan rahasia Obsidian dan pilih di pengaturan (Input suara).",
  micDenied: "Obsidian tidak boleh memakai mikrofon. Izinkan di pengaturan privasi sistem, lalu mulai ulang Obsidian.", micNoDevice: "Mikrofon tidak ditemukan.", micUnsupported: "Merekam tidak tersedia di sini.", micOther: "Mikrofon tidak dapat dibuka: {msg}",
  voiceFailed: "Suara ke teks gagal: {msg}", voiceFailedPartial: "Suara ke teks gagal di tengah jalan: {msg} Teks yang dikenali sampai saat itu sudah dimasukkan.", voiceMax: "Rekaman mencapai batas waktu dan dihentikan.", voiceNothing: "Tidak ada yang dikenali.", voiceNoEditor: "Buka catatan dan letakkan kursor di tempat teks akan masuk.",
  setVoiceHeading: "Input suara", setVoiceProvider: "Layanan suara ke teks", setVoiceProviderDesc: "Rekaman Anda dikirim ke layanan ini untuk diubah menjadi teks. Mati: tidak ada yang direkam atau dikirim.", setVoiceOff: "Mati", setVoiceCustom: "Server Anda sendiri (kompatibel OpenAI)",
  setVoiceUrl: "Alamat server", setVoiceUrlDesc: "Dasar API, misalnya http://127.0.0.1:8000/v1. Server yang menyediakan /audio/transcriptions bisa dipakai: speaches, LocalAI, vLLM, server whisper.cpp dengan --inference-path.",
  setVoiceModel: "Model", setVoiceModelDesc: "Kosong: {model}.", setVoiceKey: "Kunci API", setVoiceKeyDesc: "Disimpan di penyimpanan rahasia Obsidian, bukan di pengaturan plugin. Tidak perlu untuk server sendiri tanpa kunci.",
  setVoiceLang: "Bahasa", setVoiceLangObsidian: "Bahasa Obsidian", setVoiceLangAuto: "Deteksi", setVoiceVocab: "Kata yang diharapkan", setVoiceVocabDesc: "Nama dan istilah, dipisahkan koma, agar layanan menuliskannya dengan benar.",
  setVoiceMax: "Rekaman terpanjang (menit)", setVoiceSendAfter: "Langsung kirim di panel obrolan", setVoiceSendAfterDesc: "Mati: teks dimasukkan ke kotak input agar bisa diperiksa sebelum dikirim.",
};

const IT: Catalog = {
  micStart: "Dettatura", micStop: "Ferma e trascrivi", micRecording: "● Registrazione {time}", micTranscribing: "Trascrizione…", micHint: "Fai clic di nuovo o premi lo stesso tasto per fermare. Esc annulla.",
  cmdVoicePanel: "Dettatura nel pannello della chat (avvia o ferma)", cmdVoiceNote: "Dettatura nella nota, al cursore (avvia o ferma)", cmdVoiceCancel: "Annulla la dettatura",
  voiceOff: "La dettatura è disattivata. Scegli un servizio di trascrizione nelle impostazioni (Dettatura).", voiceNoUrl: "Imposta l’indirizzo del tuo server di trascrizione nelle impostazioni (Dettatura).", voiceNoKey: "Salva la chiave API del servizio nell’archivio dei segreti di Obsidian e sceglila nelle impostazioni (Dettatura).",
  micDenied: "Obsidian non può usare il microfono. Consentilo nelle impostazioni della privacy del sistema, poi riavvia Obsidian.", micNoDevice: "Nessun microfono trovato.", micUnsupported: "Qui non è possibile registrare.", micOther: "Impossibile aprire il microfono: {msg}",
  voiceFailed: "La trascrizione non è riuscita: {msg}", voiceFailedPartial: "La trascrizione si è interrotta a metà: {msg} Il testo riconosciuto fino ad allora è stato inserito.", voiceMax: "La registrazione ha raggiunto il limite di tempo ed è stata fermata.", voiceNothing: "Non è stato riconosciuto nulla.", voiceNoEditor: "Apri una nota e metti il cursore dove deve andare il testo.",
  setVoiceHeading: "Dettatura", setVoiceProvider: "Servizio di trascrizione", setVoiceProviderDesc: "La registrazione viene inviata a questo servizio per essere trasformata in testo. Disattivato: non si registra né si invia nulla.", setVoiceOff: "Disattivato", setVoiceCustom: "Il tuo server (compatibile con OpenAI)",
  setVoiceUrl: "Indirizzo del server", setVoiceUrlDesc: "La base dell’API, ad es. http://127.0.0.1:8000/v1. Vanno bene i server con /audio/transcriptions: speaches, LocalAI, vLLM, il server di whisper.cpp con --inference-path.",
  setVoiceModel: "Modello", setVoiceModelDesc: "Vuoto: {model}.", setVoiceKey: "Chiave API", setVoiceKeyDesc: "Conservata nell’archivio dei segreti di Obsidian, non nelle impostazioni del plugin. Non serve per un tuo server senza chiave.",
  setVoiceLang: "Lingua", setVoiceLangObsidian: "La lingua di Obsidian", setVoiceLangAuto: "Rileva", setVoiceVocab: "Parole attese", setVoiceVocabDesc: "Nomi e termini, separati da virgole, perché il servizio li scriva bene.",
  setVoiceMax: "Registrazione più lunga (minuti)", setVoiceSendAfter: "Invia subito nel pannello della chat", setVoiceSendAfterDesc: "Disattivato: il testo va nella casella di immissione, da controllare prima dell’invio.",
};

const JA: Catalog = {
  micStart: "音声入力", micStop: "止めて文字にする", micRecording: "● 録音中 {time}", micTranscribing: "文字にしています…", micHint: "止めるにはもう一度クリックするか、同じキーを押します。Esc で取り消します。",
  cmdVoicePanel: "チャットパネルに音声入力（開始・終了）", cmdVoiceNote: "ノートのカーソル位置に音声入力（開始・終了）", cmdVoiceCancel: "音声入力を取り消す",
  voiceOff: "音声入力はオフです。設定（音声入力）で音声認識のサービスを選んでください。", voiceNoUrl: "設定（音声入力）で、音声認識のサーバーのアドレスを指定してください。", voiceNoKey: "サービスの API キーを Obsidian のシークレットの保管庫に保存し、設定（音声入力）で選んでください。",
  micDenied: "Obsidian がマイクを使う許可がありません。システムのプライバシーの設定で許可し、Obsidian を起動し直してください。", micNoDevice: "マイクが見つかりません。", micUnsupported: "ここでは録音できません。", micOther: "マイクを開けませんでした：{msg}",
  voiceFailed: "音声を文字にできませんでした：{msg}", voiceFailedPartial: "音声を文字にする途中で失敗しました：{msg} それまでに認識した文は入れてあります。", voiceMax: "録音の長さの上限に達したので、止めました。", voiceNothing: "何も認識できませんでした。", voiceNoEditor: "ノートを開き、文を入れたい場所にカーソルを置いてください。",
  setVoiceHeading: "音声入力", setVoiceProvider: "音声認識のサービス", setVoiceProviderDesc: "録音はこのサービスに送られ、文字になります。オフ：録音も送信もしません。", setVoiceOff: "オフ", setVoiceCustom: "自分のサーバー（OpenAI 互換）",
  setVoiceUrl: "サーバーのアドレス", setVoiceUrlDesc: "API の基点。例：http://127.0.0.1:8000/v1。/audio/transcriptions を持つサーバーが使えます（speaches、LocalAI、vLLM、--inference-path を付けた whisper.cpp のサーバー）。",
  setVoiceModel: "モデル", setVoiceModelDesc: "空なら {model}。", setVoiceKey: "API キー", setVoiceKeyDesc: "プラグインの設定ではなく、Obsidian のシークレットの保管庫に置きます。キーのない自分のサーバーでは要りません。",
  setVoiceLang: "言語", setVoiceLangObsidian: "Obsidian の言語", setVoiceLangAuto: "自動で判定", setVoiceVocab: "出てくる語", setVoiceVocabDesc: "名前や用語をカンマで区切って書くと、サービスが正しく書きやすくなります。",
  setVoiceMax: "録音の最長（分）", setVoiceSendAfter: "チャットパネルではすぐに送る", setVoiceSendAfterDesc: "オフ：文は入力欄に入るので、確かめてから送れます。",
};

const KO: Catalog = {
  micStart: "음성 입력", micStop: "멈추고 받아쓰기", micRecording: "● 녹음 중 {time}", micTranscribing: "받아쓰는 중…", micHint: "멈추려면 다시 클릭하거나 같은 키를 누르세요. Esc로 취소합니다.",
  cmdVoicePanel: "채팅 패널에 음성 입력(시작 또는 중지)", cmdVoiceNote: "노트의 커서 위치에 음성 입력(시작 또는 중지)", cmdVoiceCancel: "음성 입력 취소",
  voiceOff: "음성 입력이 꺼져 있습니다. 설정(음성 입력)에서 음성 인식 서비스를 고르세요.", voiceNoUrl: "설정(음성 입력)에서 음성 인식 서버의 주소를 지정하세요.", voiceNoKey: "서비스의 API 키를 Obsidian 시크릿 저장소에 저장하고 설정(음성 입력)에서 고르세요.",
  micDenied: "Obsidian이 마이크를 쓸 권한이 없습니다. 시스템의 개인정보 보호 설정에서 허용한 뒤 Obsidian을 다시 시작하세요.", micNoDevice: "마이크를 찾을 수 없습니다.", micUnsupported: "여기서는 녹음할 수 없습니다.", micOther: "마이크를 열지 못했습니다: {msg}",
  voiceFailed: "음성을 글자로 바꾸지 못했습니다: {msg}", voiceFailedPartial: "음성을 글자로 바꾸던 중에 실패했습니다: {msg} 그때까지 인식한 글은 넣어 두었습니다.", voiceMax: "녹음이 최대 길이에 도달해 멈췄습니다.", voiceNothing: "인식된 것이 없습니다.", voiceNoEditor: "노트를 열고 글이 들어갈 곳에 커서를 두세요.",
  setVoiceHeading: "음성 입력", setVoiceProvider: "음성 인식 서비스", setVoiceProviderDesc: "녹음은 이 서비스로 보내져 글자로 바뀝니다. 끔: 아무것도 녹음하거나 보내지 않습니다.", setVoiceOff: "끔", setVoiceCustom: "직접 운영하는 서버(OpenAI 호환)",
  setVoiceUrl: "서버 주소", setVoiceUrlDesc: "API의 기본 주소. 예: http://127.0.0.1:8000/v1. /audio/transcriptions가 있는 서버를 쓸 수 있습니다: speaches, LocalAI, vLLM, --inference-path를 붙인 whisper.cpp 서버.",
  setVoiceModel: "모델", setVoiceModelDesc: "비우면 {model}.", setVoiceKey: "API 키", setVoiceKeyDesc: "플러그인 설정이 아니라 Obsidian 시크릿 저장소에 둡니다. 키가 없는 자체 서버에는 필요 없습니다.",
  setVoiceLang: "언어", setVoiceLangObsidian: "Obsidian의 언어", setVoiceLangAuto: "자동 감지", setVoiceVocab: "나올 단어", setVoiceVocabDesc: "이름과 용어를 쉼표로 구분해 적으면 서비스가 바르게 적는 데 도움이 됩니다.",
  setVoiceMax: "최장 녹음(분)", setVoiceSendAfter: "채팅 패널에서 바로 보내기", setVoiceSendAfterDesc: "끔: 글이 입력란에 들어가므로 확인한 뒤 보낼 수 있습니다.",
};

const PT_BR: Catalog = {
  micStart: "Entrada por voz", micStop: "Parar e transcrever", micRecording: "● Gravando {time}", micTranscribing: "Transcrevendo…", micHint: "Clique de novo ou pressione a mesma tecla para parar. Esc cancela.",
  cmdVoicePanel: "Entrada por voz no painel de chat (iniciar ou parar)", cmdVoiceNote: "Entrada por voz na nota, no cursor (iniciar ou parar)", cmdVoiceCancel: "Cancelar a entrada por voz",
  voiceOff: "A entrada por voz está desligada. Escolha um serviço de voz para texto nas configurações (Entrada por voz).", voiceNoUrl: "Defina o endereço do seu servidor de voz para texto nas configurações (Entrada por voz).", voiceNoKey: "Salve a chave de API do serviço no armazenamento de segredos do Obsidian e escolha-a nas configurações (Entrada por voz).",
  micDenied: "O Obsidian não pode usar o microfone. Permita nas configurações de privacidade do sistema e reinicie o Obsidian.", micNoDevice: "Nenhum microfone foi encontrado.", micUnsupported: "Não é possível gravar aqui.", micOther: "Não foi possível abrir o microfone: {msg}",
  voiceFailed: "A transcrição falhou: {msg}", voiceFailedPartial: "A transcrição falhou no meio: {msg} O texto reconhecido até então foi inserido.", voiceMax: "A gravação atingiu o limite de tempo e foi parada.", voiceNothing: "Nada foi reconhecido.", voiceNoEditor: "Abra uma nota e coloque o cursor onde o texto deve entrar.",
  setVoiceHeading: "Entrada por voz", setVoiceProvider: "Serviço de voz para texto", setVoiceProviderDesc: "Sua gravação é enviada a este serviço para virar texto. Desligado: nada é gravado nem enviado.", setVoiceOff: "Desligado", setVoiceCustom: "Seu próprio servidor (compatível com OpenAI)",
  setVoiceUrl: "Endereço do servidor", setVoiceUrlDesc: "A base da API, por ex. http://127.0.0.1:8000/v1. Servem servidores com /audio/transcriptions: speaches, LocalAI, vLLM, o servidor do whisper.cpp com --inference-path.",
  setVoiceModel: "Modelo", setVoiceModelDesc: "Vazio: {model}.", setVoiceKey: "Chave de API", setVoiceKeyDesc: "Fica no armazenamento de segredos do Obsidian, não nas configurações do plugin. Não é necessária para um servidor próprio sem chave.",
  setVoiceLang: "Idioma", setVoiceLangObsidian: "O idioma do Obsidian", setVoiceLangAuto: "Detectar", setVoiceVocab: "Palavras esperadas", setVoiceVocabDesc: "Nomes e termos, separados por vírgulas, para o serviço escrevê-los certo.",
  setVoiceMax: "Gravação mais longa (minutos)", setVoiceSendAfter: "Enviar na hora no painel de chat", setVoiceSendAfterDesc: "Desligado: o texto vai para a caixa de entrada para ser conferido antes do envio.",
};

const TR: Catalog = {
  micStart: "Sesle giriş", micStop: "Durdur ve yazıya dök", micRecording: "● Kaydediliyor {time}", micTranscribing: "Yazıya dökülüyor…", micHint: "Durdurmak için yeniden tıklayın ya da aynı tuşa basın. Esc iptal eder.",
  cmdVoicePanel: "Sohbet paneline sesle giriş (başlat ya da durdur)", cmdVoiceNote: "Notta imlecin olduğu yere sesle giriş (başlat ya da durdur)", cmdVoiceCancel: "Sesle girişi iptal et",
  voiceOff: "Sesle giriş kapalı. Ayarlarda (Sesle giriş) bir konuşmadan yazıya hizmeti seçin.", voiceNoUrl: "Ayarlarda (Sesle giriş) konuşmadan yazıya sunucunuzun adresini girin.", voiceNoKey: "Hizmetin API anahtarını Obsidian'ın gizli anahtar deposuna kaydedin ve ayarlarda (Sesle giriş) seçin.",
  micDenied: "Obsidian mikrofonu kullanamıyor. Sistemin gizlilik ayarlarından izin verin, sonra Obsidian'ı yeniden başlatın.", micNoDevice: "Mikrofon bulunamadı.", micUnsupported: "Burada kayıt yapılamaz.", micOther: "Mikrofon açılamadı: {msg}",
  voiceFailed: "Konuşma yazıya dökülemedi: {msg}", voiceFailedPartial: "Konuşmayı yazıya dökme yarıda kaldı: {msg} O ana kadar tanınan metin eklendi.", voiceMax: "Kayıt süre sınırına ulaştı ve durduruldu.", voiceNothing: "Hiçbir şey tanınmadı.", voiceNoEditor: "Bir not açın ve imleci metnin gideceği yere koyun.",
  setVoiceHeading: "Sesle giriş", setVoiceProvider: "Konuşmadan yazıya hizmeti", setVoiceProviderDesc: "Kaydınız yazıya dökülmesi için bu hizmete gönderilir. Kapalı: hiçbir şey kaydedilmez ya da gönderilmez.", setVoiceOff: "Kapalı", setVoiceCustom: "Kendi sunucunuz (OpenAI uyumlu)",
  setVoiceUrl: "Sunucu adresi", setVoiceUrlDesc: "API'nin tabanı, örneğin http://127.0.0.1:8000/v1. /audio/transcriptions sunan sunucular çalışır: speaches, LocalAI, vLLM, --inference-path ile başlatılan whisper.cpp sunucusu.",
  setVoiceModel: "Model", setVoiceModelDesc: "Boş: {model}.", setVoiceKey: "API anahtarı", setVoiceKeyDesc: "Eklentinin ayarlarında değil, Obsidian'ın gizli anahtar deposunda tutulur. Anahtarsız kendi sunucunuz için gerekmez.",
  setVoiceLang: "Dil", setVoiceLangObsidian: "Obsidian'ın dili", setVoiceLangAuto: "Algıla", setVoiceVocab: "Beklenen sözcükler", setVoiceVocabDesc: "Hizmetin doğru yazması için adlar ve terimler, virgülle ayrılmış.",
  setVoiceMax: "En uzun kayıt (dakika)", setVoiceSendAfter: "Sohbet panelinde hemen gönder", setVoiceSendAfterDesc: "Kapalı: metin giriş kutusuna konur, göndermeden önce kontrol edilebilir.",
};

const UK: Catalog = {
  micStart: "Голосове введення", micStop: "Зупинити й розпізнати", micRecording: "● Запис {time}", micTranscribing: "Розпізнавання…", micHint: "Щоб зупинити, клацніть ще раз або натисніть ту саму клавішу. Esc скасовує.",
  cmdVoicePanel: "Голосове введення в панель чату (почати або зупинити)", cmdVoiceNote: "Голосове введення в нотатку в місці курсора (почати або зупинити)", cmdVoiceCancel: "Скасувати голосове введення",
  voiceOff: "Голосове введення вимкнено. Виберіть службу розпізнавання мовлення в налаштуваннях (Голосове введення).", voiceNoUrl: "Укажіть адресу свого сервера розпізнавання мовлення в налаштуваннях (Голосове введення).", voiceNoKey: "Збережіть ключ API служби у сховищі секретів Obsidian і виберіть його в налаштуваннях (Голосове введення).",
  micDenied: "Obsidian не має дозволу на мікрофон. Дозвольте його в налаштуваннях приватності системи, потім перезапустіть Obsidian.", micNoDevice: "Мікрофон не знайдено.", micUnsupported: "Тут записувати не можна.", micOther: "Не вдалося відкрити мікрофон: {msg}",
  voiceFailed: "Не вдалося розпізнати мовлення: {msg}", voiceFailedPartial: "Розпізнавання мовлення зупинилося на півдорозі: {msg} Текст, розпізнаний до того, вставлено.", voiceMax: "Запис досяг граничної тривалості й зупинився.", voiceNothing: "Нічого не розпізнано.", voiceNoEditor: "Відкрийте нотатку й поставте курсор туди, куди має піти текст.",
  setVoiceHeading: "Голосове введення", setVoiceProvider: "Служба розпізнавання мовлення", setVoiceProviderDesc: "Запис надсилається до цієї служби, щоб перетворити його на текст. Вимкнено: нічого не записується й не надсилається.", setVoiceOff: "Вимкнено", setVoiceCustom: "Власний сервер (сумісний з OpenAI)",
  setVoiceUrl: "Адреса сервера", setVoiceUrlDesc: "Основа API, напр. http://127.0.0.1:8000/v1. Підходять сервери з /audio/transcriptions: speaches, LocalAI, vLLM, сервер whisper.cpp з --inference-path.",
  setVoiceModel: "Модель", setVoiceModelDesc: "Порожньо: {model}.", setVoiceKey: "Ключ API", setVoiceKeyDesc: "Зберігається у сховищі секретів Obsidian, а не в налаштуваннях плагіна. Для власного сервера без ключа не потрібен.",
  setVoiceLang: "Мова", setVoiceLangObsidian: "Мова Obsidian", setVoiceLangAuto: "Визначати", setVoiceVocab: "Очікувані слова", setVoiceVocabDesc: "Імена й терміни через кому, щоб служба писала їх правильно.",
  setVoiceMax: "Найдовший запис (хвилини)", setVoiceSendAfter: "Одразу надсилати в панелі чату", setVoiceSendAfterDesc: "Вимкнено: текст потрапляє в поле введення, щоб перевірити його перед надсиланням.",
};

const VI: Catalog = {
  micStart: "Nhập bằng giọng nói", micStop: "Dừng và chuyển thành chữ", micRecording: "● Đang ghi âm {time}", micTranscribing: "Đang chuyển thành chữ…", micHint: "Bấm lại hoặc nhấn cùng phím để dừng. Esc để hủy.",
  cmdVoicePanel: "Nhập bằng giọng nói vào bảng trò chuyện (bắt đầu hoặc dừng)", cmdVoiceNote: "Nhập bằng giọng nói vào ghi chú tại con trỏ (bắt đầu hoặc dừng)", cmdVoiceCancel: "Hủy nhập bằng giọng nói",
  voiceOff: "Nhập bằng giọng nói đang tắt. Hãy chọn một dịch vụ chuyển giọng nói thành chữ trong phần cài đặt (Nhập bằng giọng nói).", voiceNoUrl: "Hãy đặt địa chỉ máy chủ chuyển giọng nói thành chữ của bạn trong phần cài đặt (Nhập bằng giọng nói).", voiceNoKey: "Hãy lưu khóa API của dịch vụ vào kho bí mật của Obsidian và chọn nó trong phần cài đặt (Nhập bằng giọng nói).",
  micDenied: "Obsidian không được phép dùng micro. Hãy cho phép trong cài đặt quyền riêng tư của hệ thống, rồi khởi động lại Obsidian.", micNoDevice: "Không tìm thấy micro.", micUnsupported: "Không thể ghi âm ở đây.", micOther: "Không mở được micro: {msg}",
  voiceFailed: "Không chuyển được giọng nói thành chữ: {msg}", voiceFailedPartial: "Việc chuyển giọng nói thành chữ bị lỗi giữa chừng: {msg} Phần chữ đã nhận ra trước đó đã được chèn vào.", voiceMax: "Bản ghi âm đã đạt giới hạn thời gian và đã dừng.", voiceNothing: "Không nhận ra được gì.", voiceNoEditor: "Hãy mở một ghi chú và đặt con trỏ ở nơi cần chèn chữ.",
  setVoiceHeading: "Nhập bằng giọng nói", setVoiceProvider: "Dịch vụ chuyển giọng nói thành chữ", setVoiceProviderDesc: "Bản ghi âm được gửi tới dịch vụ này để chuyển thành chữ. Tắt: không ghi âm hay gửi gì cả.", setVoiceOff: "Tắt", setVoiceCustom: "Máy chủ của riêng bạn (tương thích OpenAI)",
  setVoiceUrl: "Địa chỉ máy chủ", setVoiceUrlDesc: "Gốc của API, ví dụ http://127.0.0.1:8000/v1. Dùng được các máy chủ có /audio/transcriptions: speaches, LocalAI, vLLM, máy chủ whisper.cpp với --inference-path.",
  setVoiceModel: "Mô hình", setVoiceModelDesc: "Để trống: {model}.", setVoiceKey: "Khóa API", setVoiceKeyDesc: "Được giữ trong kho bí mật của Obsidian, không nằm trong cài đặt của plugin. Không cần cho máy chủ riêng không có khóa.",
  setVoiceLang: "Ngôn ngữ", setVoiceLangObsidian: "Ngôn ngữ của Obsidian", setVoiceLangAuto: "Tự nhận biết", setVoiceVocab: "Từ sẽ xuất hiện", setVoiceVocabDesc: "Tên và thuật ngữ, cách nhau bằng dấu phẩy, để dịch vụ viết đúng.",
  setVoiceMax: "Bản ghi dài nhất (phút)", setVoiceSendAfter: "Gửi ngay trong bảng trò chuyện", setVoiceSendAfterDesc: "Tắt: chữ được đưa vào ô nhập để kiểm tra trước khi gửi.",
};

const ZH_HANS: Catalog = {
  micStart: "语音输入", micStop: "停止并转为文字", micRecording: "● 正在录音 {time}", micTranscribing: "正在转为文字…", micHint: "再次点击或按同一个键即可停止。按 Esc 取消。",
  cmdVoicePanel: "语音输入到对话面板（开始或停止）", cmdVoiceNote: "语音输入到笔记的光标处（开始或停止）", cmdVoiceCancel: "取消语音输入",
  voiceOff: "语音输入已关闭。请在设置（语音输入）中选择语音转文字服务。", voiceNoUrl: "请在设置（语音输入）中填写你的语音转文字服务器地址。", voiceNoKey: "请将该服务的 API 密钥保存到 Obsidian 的密钥存储中，并在设置（语音输入）中选择它。",
  micDenied: "Obsidian 没有使用麦克风的权限。请在系统的隐私设置中允许，然后重新启动 Obsidian。", micNoDevice: "找不到麦克风。", micUnsupported: "此处无法录音。", micOther: "无法打开麦克风：{msg}",
  voiceFailed: "语音转文字失败：{msg}", voiceFailedPartial: "语音转文字中途失败：{msg} 已插入此前识别出的文字。", voiceMax: "录音已达到时长上限，已停止。", voiceNothing: "没有识别出内容。", voiceNoEditor: "请打开一篇笔记，并把光标放在要插入文字的位置。",
  setVoiceHeading: "语音输入", setVoiceProvider: "语音转文字服务", setVoiceProviderDesc: "录音会发送到此服务转为文字。关闭：不录音，也不发送。", setVoiceOff: "关闭", setVoiceCustom: "自己的服务器（兼容 OpenAI）",
  setVoiceUrl: "服务器地址", setVoiceUrlDesc: "API 的基础地址，例如 http://127.0.0.1:8000/v1。提供 /audio/transcriptions 的服务器均可使用：speaches、LocalAI、vLLM、带 --inference-path 的 whisper.cpp 服务器。",
  setVoiceModel: "模型", setVoiceModelDesc: "留空则为 {model}。", setVoiceKey: "API 密钥", setVoiceKeyDesc: "保存在 Obsidian 的密钥存储中，而不是插件的设置中。没有密钥的自建服务器不需要。",
  setVoiceLang: "语言", setVoiceLangObsidian: "Obsidian 的语言", setVoiceLangAuto: "自动识别", setVoiceVocab: "会出现的词", setVoiceVocabDesc: "用逗号分隔的人名和术语，帮助服务写对。",
  setVoiceMax: "最长录音（分钟）", setVoiceSendAfter: "在对话面板中立即发送", setVoiceSendAfterDesc: "关闭：文字会放入输入框，可在发送前检查。",
};

const ZH_HANT: Catalog = {
  micStart: "語音輸入", micStop: "停止並轉為文字", micRecording: "● 正在錄音 {time}", micTranscribing: "正在轉為文字…", micHint: "再次點擊或按同一個鍵即可停止。按 Esc 取消。",
  cmdVoicePanel: "語音輸入到對話面板（開始或停止）", cmdVoiceNote: "語音輸入到筆記的游標處（開始或停止）", cmdVoiceCancel: "取消語音輸入",
  voiceOff: "語音輸入已關閉。請在設定（語音輸入）中選擇語音轉文字服務。", voiceNoUrl: "請在設定（語音輸入）中填寫你的語音轉文字伺服器位址。", voiceNoKey: "請將該服務的 API 金鑰儲存到 Obsidian 的密鑰儲存區，並在設定（語音輸入）中選擇它。",
  micDenied: "Obsidian 沒有使用麥克風的權限。請在系統的隱私設定中允許，然後重新啟動 Obsidian。", micNoDevice: "找不到麥克風。", micUnsupported: "此處無法錄音。", micOther: "無法開啟麥克風：{msg}",
  voiceFailed: "語音轉文字失敗：{msg}", voiceFailedPartial: "語音轉文字中途失敗：{msg} 已插入先前辨識出的文字。", voiceMax: "錄音已達到時長上限，已停止。", voiceNothing: "沒有辨識出內容。", voiceNoEditor: "請開啟一篇筆記，並把游標放在要插入文字的位置。",
  setVoiceHeading: "語音輸入", setVoiceProvider: "語音轉文字服務", setVoiceProviderDesc: "錄音會傳送到此服務轉為文字。關閉：不錄音，也不傳送。", setVoiceOff: "關閉", setVoiceCustom: "自己的伺服器（相容 OpenAI）",
  setVoiceUrl: "伺服器位址", setVoiceUrlDesc: "API 的基礎位址，例如 http://127.0.0.1:8000/v1。提供 /audio/transcriptions 的伺服器皆可使用：speaches、LocalAI、vLLM、帶 --inference-path 的 whisper.cpp 伺服器。",
  setVoiceModel: "模型", setVoiceModelDesc: "留空則為 {model}。", setVoiceKey: "API 金鑰", setVoiceKeyDesc: "保存在 Obsidian 的密鑰儲存區，而不是外掛的設定中。沒有金鑰的自架伺服器不需要。",
  setVoiceLang: "語言", setVoiceLangObsidian: "Obsidian 的語言", setVoiceLangAuto: "自動辨識", setVoiceVocab: "會出現的詞", setVoiceVocabDesc: "以逗號分隔的人名和術語，幫助服務寫對。",
  setVoiceMax: "最長錄音（分鐘）", setVoiceSendAfter: "在對話面板中立即送出", setVoiceSendAfterDesc: "關閉：文字會放入輸入框，可在送出前檢查。",
};

const CATALOGS: Record<Lang, Catalog> = { en: EN, de: DE, es: ES, fr: FR, id: ID, it: IT, ja: JA, ko: KO, "pt-BR": PT_BR, tr: TR, uk: UK, vi: VI, "zh-Hans": ZH_HANS, "zh-Hant": ZH_HANT };

let current: Lang = "en";

export function setVoiceLang(obsidianLang: unknown): Lang {
  current = langOf(obsidianLang);
  return current;
}

export function vt(key: VoiceKey, vars: Record<string, string | number> = {}): string {
  const s = CATALOGS[current]?.[key] ?? EN[key];
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** m:ss (h:mm:ss past an hour); digits are the same in all 14 languages. */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

/** For the tests: every catalogue has every key, with the same placeholders. */
export function voiceCatalogProblems(): string[] {
  const out: string[] = [];
  const keys = Object.keys(EN) as VoiceKey[];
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
