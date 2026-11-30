/**
 * The input bar's own strings. English and Japanese for now; the other twelve languages show
 * English until they are translated (the rest of the bar's strings come from the panel's catalogue).
 */
import { panelLang } from "../panel/i18n";

const EN = {
  barMinimize: "Minimize (the status bar icon brings it back)",
  barShow: "Claude Note CLI: show or minimize the input bar",
  barPlaceholderEnter: "Message Claude Code. / commands, @ files, [[ notes, --flags, claude …, codex … Enter sends.",
  barPlaceholderMod: "Message Claude Code. / commands, @ files, [[ notes, --flags, claude …, codex … Ctrl/Cmd+Enter sends.",
  barModelTip: "Model, effort and permission mode",
  barEffort: "Effort",
  barEffortDefault: "Effort: the model's default",
  barNewConversation: "The next message starts a new conversation.",
  barNoNote: "Open a note to write to: the conversation is written into the note.",
  barCliQuote: "A quotation mark is not closed.",
  barNoCli: "The {name} command was not found.",
  barCommandLabel: "Command",
  barCliNoOutput: "The command printed nothing.",
  barCliTimeout: "The command was stopped after two minutes. Commands that need a terminal cannot run here.",
  barCliExit: "The command ended with code {code}.",
  barClaudeCli: "Run a command of the Claude Code CLI.",
  barCodexCli: "Run a command of the Codex CLI.",
  cmdToggleBar: "Show or minimize the input bar",
  cmdFocusBar: "Focus the input bar",
  cmdSendSelectionBar: "Send the selection to the input bar",
};

export type BarKey = keyof typeof EN;

const JA: Record<BarKey, string> = {
  barMinimize: "最小化（ステータスバーのアイコンで戻します）",
  barShow: "Claude Note CLI：入力欄を表示・最小化",
  barPlaceholderEnter: "Claude Code に指示。/ コマンド、@ ファイル、[[ ノート、--フラグ、claude …、codex … Enter で送信。",
  barPlaceholderMod: "Claude Code に指示。/ コマンド、@ ファイル、[[ ノート、--フラグ、claude …、codex … Ctrl/Cmd+Enter で送信。",
  barModelTip: "モデル、思考量、権限モード",
  barEffort: "思考量",
  barEffortDefault: "思考量：モデルの既定",
  barNewConversation: "次のメッセージから新しい会話を始めます。",
  barNoNote: "書き込むノートを開いてください。会話はノートに書かれます。",
  barCliQuote: "引用符が閉じていません。",
  barNoCli: "{name} コマンドが見つかりません。",
  barCommandLabel: "コマンド",
  barCliNoOutput: "コマンドは何も出力しませんでした。",
  barCliTimeout: "2分たったのでコマンドを止めました。端末が必要なコマンドはここでは実行できません。",
  barCliExit: "コマンドはコード {code} で終わりました。",
  barClaudeCli: "Claude Code CLI のコマンドを実行します。",
  barCodexCli: "Codex CLI のコマンドを実行します。",
  cmdToggleBar: "入力欄を表示・最小化",
  cmdFocusBar: "入力欄にフォーカス",
  cmdSendSelectionBar: "選択範囲を入力欄に送る",
};

export function bt(key: BarKey, vars: Record<string, string | number> = {}): string {
  const s = (panelLang() === "ja" ? JA[key] : undefined) ?? EN[key];
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}
