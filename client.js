window.__ModuleLoader__.load({
  id: '@local/dsh-wisdom-quiz',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'wisdomQuiz'
    const ROUTE = (path) => `wisdom-quiz/${path}`
    const MAX_IMAGE_BYTES = 15 * 1024 * 1024

    const ZH = {
      'launcher': '傻瓜大师',
      'title': '傻瓜大师',
      'subtitle': '截图识题 · 本地匹配',
      'end': '结束',
      'statusLoading': '正在读取本地题库…',
      'statusReady': '本地题库 {count} 题 · 仅本机处理',
      'statusFailed': '无法读取本地题库状态',
      'introTitle': '截图识题，马上看答案',
      'intro': '点击「截图」立即冻结屏幕；拖选题目文字，松开即自动识别并匹配本地题库。',
      'flowShot': '截图框选',
      'flowOcr': '本地 OCR',
      'flowMatch': '向量匹配',
      'screenshot': '截图',
      'chooseImage': '选择图片',
      'selecting': '请在屏幕上框选题目…',
      'selectingHint': '在冻结画面中拖动鼠标框选题目；也可用方向键移动选区、Shift+方向键缩放、Enter 确认；Esc 或右键取消。',
      'workingOcr': '正在识别题目…',
      'workingMatch': '正在匹配题库…',
      'stageOcr': 'OCR 识别',
      'stageMatch': '题库匹配',
      'answer': '建议答案',
      'matchedQuestion': '匹配题目',
      'lowConfidence': '匹配度较低，请对照候选答案或修正 OCR 文字后再选择。',
      'stale': 'OCR 文字已修改，下方仍是上一次的匹配结果；点击「按文字重新匹配」更新。',
      'noCandidates': '没有找到匹配的题库条目。请修正下方的 OCR 文字后重新匹配，或重新截图。',
      'candidates': '候选匹配',
      'candidatesHint': '点击可切换答案。',
      'ocrTextLabel': 'OCR 识别文字（可修正）',
      'ocrPlaceholder': '识别出的题目文字会显示在这里',
      'rematch': '按文字重新匹配',
      'rematching': '正在重新匹配…',
      'next': '再截一题',
      'perf': 'OCR {ocr} ms · 匹配 {match} ms',
      'privacy': '图片和 OCR 文字只在本机处理，不会发送给模型或网络服务。',
      'captureHint': '拖动鼠标框选题目 · 方向键移动 / Shift+方向键缩放 / Enter 确认 · Esc 或右键取消',
      'notice.captureCancelled': '已取消截图。可以按「截图」重新框选，或选择已有图片。',
      'confidence.high': '高置信度',
      'confidence.medium': '较高置信度',
      'confidence.low': '低置信度',
      'error.local.imageType': '请选择 PNG 或 JPEG 图片。',
      'error.local.imageTooLarge': '图片超过 15 MB，请先裁剪到只包含题目后再试。',
      'error.local.emptyOcr': '没有识别到文字。请将题目文字框得更紧凑、清晰一些后重试。',
      'error.local.emptyText': '识别文字为空，请先输入题目文字。',
      'error.local.readFailed': '读取图片失败，请重新选择图片。',
      'error.network': '无法连接本地答题服务：{detail}',
      'error.requestFailed': '本地答题服务返回错误（HTTP {status}）。',
      'error.unexpected': '操作没有完成：{detail}',
      'error.server.ocr-language-unavailable': 'Windows 未安装“中文（简体）”OCR 语言包，请在系统设置中安装后重试。',
      'error.server.ocr-timeout': 'OCR 识别超时，请缩小框选范围后重试。',
      'error.server.ocr-failed': 'Windows OCR 识别失败，请重新截图并只框选清晰的题目文字。',
      'error.server.unsupported-platform': '截图与 OCR 目前仅支持 Windows 10/11。',
      'error.server.bad-image': '图片数据无效，请重新截图或选择图片。',
      'error.server.payload-too-large': '图片或文字过大，请只框选题目文字后重试。',
      'error.server.forbidden': '当前会话没有权限调用本地答题服务。',
      'error.server.internal-error': '本地答题服务处理失败，请重试。',
      'error.server.bad-request': '请求格式有误，请重试。',
      'error.server.unsupported-media-type': '本地服务拒绝了请求格式，请重试。',
      'error.server.screenshot-too-small': '框选区域太小，请重新框选包含题目的区域。',
      'error.server.screenshot-timeout': '等待框选超时，请重新截图。',
      'error.server.screenshot-failed': '截图失败，请确认当前桌面可以截取后重试。',
      'error.server.screenshot-too-large': '框选区域过大，请只框选题目文字后重试。',
      'error.server.screenshot-cancelled': '已取消截图。',
    }

    const EN = {
      'launcher': '傻瓜大师',
      'title': '傻瓜大师',
      'subtitle': 'Screenshot · local match',
      'end': 'End',
      'statusLoading': 'Loading the local question bank…',
      'statusReady': '{count} local questions · on-device only',
      'statusFailed': 'Could not read the local question-bank status',
      'introTitle': 'Screenshot a question. Get the answer.',
      'intro': 'Select Screenshot to freeze the screen immediately, then drag over the question text and release to recognize and match it automatically.',
      'flowShot': 'Frame the question',
      'flowOcr': 'Local OCR',
      'flowMatch': 'Vector match',
      'screenshot': 'Screenshot',
      'chooseImage': 'Choose image',
      'selecting': 'Frame the question on screen…',
      'selectingHint': 'Drag over the question on the frozen screen. You can also move the selection with the arrow keys, resize with Shift+arrows, and press Enter to confirm. Esc or right-click cancels.',
      'workingOcr': 'Recognizing the question…',
      'workingMatch': 'Matching the question bank…',
      'stageOcr': 'OCR',
      'stageMatch': 'Question-bank match',
      'answer': 'Suggested answer',
      'matchedQuestion': 'Matched question',
      'lowConfidence': 'Confidence is low. Compare the candidates or correct the OCR text before choosing.',
      'stale': 'The OCR text has changed, but the result below is still from the previous text. Select Match this text again to update it.',
      'noCandidates': 'No matching question-bank entry was found. Correct the OCR text below and match again, or take another screenshot.',
      'candidates': 'Candidate matches',
      'candidatesHint': 'Select one to switch the suggested answer.',
      'ocrTextLabel': 'OCR text (editable)',
      'ocrPlaceholder': 'Recognized question text will appear here',
      'rematch': 'Match this text again',
      'rematching': 'Matching again…',
      'next': 'Screenshot another',
      'perf': 'OCR {ocr} ms · match {match} ms',
      'privacy': 'Images and OCR text stay on this machine and are never sent to a model or network service.',
      'captureHint': 'Drag to frame the question · arrows move / Shift+arrows resize / Enter confirms · Esc or right-click cancels',
      'notice.captureCancelled': 'Screenshot cancelled. Select Screenshot again, or choose an existing image.',
      'confidence.high': 'High confidence',
      'confidence.medium': 'Medium confidence',
      'confidence.low': 'Low confidence',
      'error.local.imageType': 'Choose a PNG or JPEG image.',
      'error.local.imageTooLarge': 'The image is over 15 MB. Crop it to the question only and try again.',
      'error.local.emptyOcr': 'No text was recognized. Frame the question text more tightly and clearly, then try again.',
      'error.local.emptyText': 'The recognized text is empty. Enter the question text first.',
      'error.local.readFailed': 'Could not read the image. Choose it again.',
      'error.network': 'Could not reach the local quiz service: {detail}',
      'error.requestFailed': 'The local quiz service returned an error (HTTP {status}).',
      'error.unexpected': 'The action did not finish: {detail}',
      'error.server.ocr-language-unavailable': 'The Windows Chinese (Simplified) OCR language is not installed. Add it in Windows Settings and try again.',
      'error.server.ocr-timeout': 'OCR timed out. Frame a smaller question region and try again.',
      'error.server.ocr-failed': 'Windows OCR failed. Take another screenshot and frame only the clear question text.',
      'error.server.unsupported-platform': 'Screenshot selection and OCR currently support Windows 10/11 only.',
      'error.server.bad-image': 'The image data is invalid. Take another screenshot or choose another image.',
      'error.server.payload-too-large': 'The image or text is too large. Frame only the question text and try again.',
      'error.server.forbidden': 'This session is not allowed to use the local quiz service.',
      'error.server.internal-error': 'The local quiz service could not finish the request. Try again.',
      'error.server.bad-request': 'The request format was invalid. Try again.',
      'error.server.unsupported-media-type': 'The local service rejected the request format. Try again.',
      'error.server.screenshot-too-small': 'The selected region is too small. Frame the full question and try again.',
      'error.server.screenshot-timeout': 'Selection timed out. Take a new screenshot.',
      'error.server.screenshot-failed': 'The screenshot failed. Check that the desktop can be captured and try again.',
      'error.server.screenshot-too-large': 'The selected region is too large. Frame only the question text and try again.',
      'error.server.screenshot-cancelled': 'Screenshot cancelled.',
    }

    const CSS = `
.wq-launcher {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 8px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 13px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color .15s ease, color .15s ease;
}
.wq-launcher[data-wide="false"] { width: 32px; padding: 0; }
.wq-launcher:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.wq-launcher:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.wq-panel {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 40;
  display: flex;
  flex-direction: column;
  width: min(420px, calc(100vw - 24px));
  max-height: calc(100vh - 24px);
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 16px;
  background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  line-height: 1.5;
  outline: none;
}
.wq-panel *, .wq-panel *::before, .wq-panel *::after { box-sizing: border-box; }
.wq-header {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px 16px 12px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.wq-brand { display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; }
.wq-title { font-size: 15px; font-weight: 650; line-height: 1.3; color: var(--dsw-alias-label-primary); }
.wq-subtitle { margin-top: 2px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.wq-end {
  flex: 0 0 auto;
  min-height: 28px;
  padding: 0 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
  transition: background-color .15s ease, color .15s ease;
}
.wq-end:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.wq-end:focus-visible, .wq-btn:focus-visible, .wq-candidate:focus-visible, .wq-textarea:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
.wq-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px 16px 16px;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.wq-status { display: flex; align-items: center; gap: 6px; min-height: 18px; font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.wq-dot { flex: 0 0 auto; width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-idle-primary); }
.wq-dot[data-tone="ok"] { background: var(--dsw-alias-state-success-primary); }
.wq-dot[data-tone="err"] { background: var(--dsw-alias-state-error-primary); }
.wq-card {
  padding: 13px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
}
.wq-intro-title { margin: 0 0 5px; font-size: 14px; font-weight: 650; line-height: 1.4; color: var(--dsw-alias-label-primary); }
.wq-intro-text { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.wq-flow { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 12px 0 13px; padding: 0; list-style: none; }
.wq-flow-item { display: inline-flex; align-items: center; gap: 5px; padding: 3px 7px 3px 4px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.wq-flow-index { display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; border-radius: 50%; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 10px; font-weight: 700; line-height: 1; }
.wq-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.wq-btn {
  min-height: 36px;
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: 10px;
  font: inherit;
  font-weight: 600;
  line-height: 1.2;
  cursor: pointer;
  transition: background-color .15s ease, border-color .15s ease, opacity .15s ease;
}
.wq-btn-primary { background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
.wq-btn-primary:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 84%, var(--dsw-alias-label-primary)); }
.wq-btn-secondary { border-color: var(--dsw-alias-border-l2); background: transparent; color: var(--dsw-alias-label-primary); }
.wq-btn-secondary:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
.wq-btn:disabled { opacity: .55; cursor: not-allowed; }
.wq-btn-small { min-height: 30px; padding: 0 11px; font-size: 12px; border-radius: 8px; }
.wq-hint { margin: 10px 0 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.55; }
.wq-error, .wq-notice, .wq-info {
  padding: 9px 11px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 9px;
  font-size: 12px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}
.wq-error { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 48%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color: var(--dsw-alias-label-primary); }
.wq-notice { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); }
.wq-info { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); }
.wq-progress { display: flex; flex-direction: column; gap: 12px; }
.wq-progress-title { display: flex; align-items: center; gap: 8px; font-size: 13.5px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.wq-spinner { flex: 0 0 auto; width: 15px; height: 15px; border: 2px solid var(--dsw-alias-border-l2); border-top-color: var(--dsw-alias-brand-primary); border-radius: 50%; animation: wq-spin .8s linear infinite; }
.wq-steps { display: flex; flex-direction: column; gap: 7px; margin: 0; padding: 0; list-style: none; }
.wq-step { display: flex; align-items: center; gap: 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; opacity: .55; }
.wq-step[data-state="active"] { color: var(--dsw-alias-label-primary); opacity: 1; font-weight: 600; }
.wq-step[data-state="done"] { opacity: .85; }
.wq-step-index { display: inline-flex; align-items: center; justify-content: center; width: 17px; height: 17px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 50%; font-size: 10px; }
.wq-step[data-state="active"] .wq-step-index { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
.wq-step[data-state="done"] .wq-step-index { border-color: var(--dsw-alias-state-success-primary); background: var(--dsw-alias-state-success-primary); color: var(--dsw-alias-bg-base); }
.wq-answer-card {
  padding: 14px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 34%, var(--dsw-alias-border-l1));
  border-radius: 12px;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, var(--dsw-alias-bg-layer-1));
}
.wq-answer-card:focus { outline: none; }
.wq-info:focus { outline: none; }
.wq-answer-card[data-stale="true"] .wq-answer { opacity: .72; }
.wq-answer-head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-bottom: 7px; }
.wq-eyebrow { color: var(--dsw-alias-label-secondary); font-size: 11.5px; font-weight: 600; }
.wq-chip { display: inline-flex; align-items: center; max-width: 100%; padding: 2px 8px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 11px; font-weight: 600; line-height: 1.5; }
.wq-chip[data-confidence="high"] { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 40%, var(--dsw-alias-border-l1)); color: var(--dsw-alias-state-success-primary); }
.wq-chip[data-confidence="medium"] { border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 40%, var(--dsw-alias-border-l1)); color: var(--dsw-alias-state-warn-primary); }
.wq-chip[data-confidence="low"] { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l1)); color: var(--dsw-alias-state-error-primary); }
.wq-answer { margin: 0 0 10px; color: var(--dsw-alias-label-primary); font-size: 25px; font-weight: 720; line-height: 1.35; letter-spacing: .01em; overflow-wrap: anywhere; white-space: pre-wrap; }
.wq-matched { display: flex; flex-wrap: wrap; gap: 4px 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.55; }
.wq-matched-label { flex: 0 0 auto; color: var(--dsw-alias-label-secondary); opacity: .8; }
.wq-matched-label::after { content: " ·"; opacity: .55; }
.wq-low { margin: 10px 0 0; padding-top: 9px; border-top: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-state-warn-primary); font-size: 11.5px; line-height: 1.55; }
.wq-section { display: flex; flex-direction: column; gap: 6px; }
.wq-section-title { margin: 0; color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 650; }
.wq-section-hint { margin: -2px 0 1px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.wq-candidate-list { display: flex; flex-direction: column; gap: 6px; }
.wq-candidate {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  width: 100%;
  padding: 8px 9px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 9px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background-color .15s ease, border-color .15s ease;
}
.wq-candidate:hover { background: var(--dsw-alias-bg-layer-2); }
.wq-candidate[aria-pressed="true"] { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent); }
.wq-candidate-score { flex: 0 0 auto; min-width: 38px; color: var(--dsw-alias-label-secondary); font-size: 11px; font-variant-numeric: tabular-nums; line-height: 1.5; }
.wq-candidate-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.wq-candidate-answer { color: var(--dsw-alias-label-primary); font-size: 12.5px; font-weight: 600; line-height: 1.45; overflow-wrap: anywhere; }
.wq-candidate-question { color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.45; overflow-wrap: anywhere; }
.wq-textarea {
  width: 100%;
  min-height: 72px;
  resize: vertical;
  padding: 8px 9px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 9px;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 1.55;
}
.wq-textarea::placeholder { color: var(--dsw-alias-label-secondary); opacity: .75; }
.wq-textarea:disabled { opacity: .7; cursor: not-allowed; }
.wq-inline-actions { display: flex; justify-content: flex-start; margin-top: 1px; }
.wq-perf { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11px; font-variant-numeric: tabular-nums; }
.wq-caption { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.55; margin: 0; }
@keyframes wq-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .wq-spinner { animation: none; }
  .wq-launcher, .wq-btn, .wq-end, .wq-candidate { transition: none; }
}
@media (max-width: 560px) {
  .wq-panel { right: 8px; bottom: 8px; width: calc(100vw - 16px); max-height: calc(100vh - 16px); }
}
`

    function QuizMark({ size = 18 }) {
      return h(
        'svg',
        {
          viewBox: '0 0 36 36',
          width: size,
          height: size,
          'aria-hidden': true,
          focusable: false,
          style: { display: 'block', flex: '0 0 auto' },
        },
        h('path', {
          d: 'M8.5 6.5h19a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H17l-6.3 4.6.9-4.6H8.5a4 4 0 0 1-4-4v-12a4 4 0 0 1 4-4Z',
          fill: '#F6D98C',
          stroke: '#2459D6',
          strokeWidth: 2.6,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M11.2 16.6l4.1 4.2 9.2-9.3',
          fill: 'none',
          stroke: '#176E57',
          strokeWidth: 3.4,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      )
    }

    function createOpenStore() {
      let open = false
      const listeners = new Set()
      return {
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        getSnapshot() {
          return open
        },
        set(next) {
          if (open === next) return
          open = next
          for (const listener of [...listeners]) listener()
        },
      }
    }

    async function requestJson(path, options = {}) {
      let response
      try {
        response = await fetch(ROUTE(path), {
          credentials: 'same-origin',
          ...options,
          headers: {
            'content-type': 'application/json',
            ...(options.headers || {}),
          },
        })
      } catch (error) {
        if (error && error.name === 'AbortError') throw error
        const wrapped = new Error('network')
        wrapped.quizError = { kind: 'network', detail: error && error.message ? String(error.message) : '' }
        throw wrapped
      }

      let payload = null
      try {
        payload = await response.json()
      } catch {
        payload = null
      }
      if (!response.ok || payload === null || payload.ok === false) {
        const wrapped = new Error('request failed')
        wrapped.quizError = {
          kind: 'http',
          status: response.status,
          serverCode: payload && typeof payload.code === 'string' ? payload.code : '',
          detail: payload && typeof payload.message === 'string' ? payload.message : '',
        }
        throw wrapped
      }
      return payload
    }

    function localQuizError(code) {
      const error = new Error(code)
      error.quizError = { kind: 'local', code }
      return error
    }

    function toQuizError(error) {
      if (error && error.quizError) return error.quizError
      return { kind: 'unexpected', detail: error && error.message ? String(error.message) : '' }
    }

    function errorText(error, t) {
      if (error === null || error === undefined) return ''
      if (error.kind === 'network') return t('error.network', { detail: error.detail || '—' })
      if (error.kind === 'http') {
        const key = `error.server.${error.serverCode || ''}`
        const translated = t(key)
        return translated === key ? t('error.requestFailed', { status: error.status }) : translated
      }
      if (error.kind === 'local') return t(`error.local.${error.code}`)
      return t('error.unexpected', { detail: error.detail || '' })
    }

    function blobToDataUrl(blob) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(localQuizError('readFailed'))
        reader.readAsDataURL(blob)
      })
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        const openStore = createOpenStore()

        const subscribeOpen = (listener) => openStore.subscribe(listener)
        const getOpen = () => openStore.getSnapshot()
        const subscribeLocale = (listener) => ctx.locale.subscribe(listener)
        const getLocale = () => ctx.locale.getSnapshot()

        function useT() {
          React.useSyncExternalStore(subscribeLocale, getLocale, getLocale)
          return t
        }

        function Launcher(props) {
          const translate = useT()
          const open = React.useSyncExternalStore(subscribeOpen, getOpen, getOpen)
          const wide = Boolean(props && props.wide)
          return h(
            React.Fragment,
            null,
            h('style', null, CSS),
            h(
              'button',
              {
                type: 'button',
                className: 'wq-launcher',
                'data-wide': wide,
                'aria-label': translate('launcher'),
                'aria-haspopup': 'dialog',
                'aria-expanded': open,
                'data-wq-launcher': 'true',
                title: translate('launcher'),
                onClick: () => openStore.set(!open),
              },
              h(QuizMark, { size: 17 }),
              wide ? h('span', null, translate('launcher')) : null,
            ),
          )
        }

        function Panel() {
          const translate = useT()
          const panelRef = React.useRef(null)
          const fileInputRef = React.useRef(null)
          const runIdRef = React.useRef(0)
          const abortRef = React.useRef(null)
          const aliveRef = React.useRef(true)
          const [status, setStatus] = React.useState({ loading: true, count: 0, tone: 'idle' })
          const [phase, setPhase] = React.useState('idle')
          const [workStep, setWorkStep] = React.useState('ocr')
          const [ocrText, setOcrText] = React.useState('')
          const [matchResult, setMatchResult] = React.useState(null)
          const [selectedCandidate, setSelectedCandidate] = React.useState(0)
          const [ocrMs, setOcrMs] = React.useState(null)
          const [matchMs, setMatchMs] = React.useState(null)
          const [rematching, setRematching] = React.useState(false)
          const [error, setError] = React.useState(null)
          const [notice, setNotice] = React.useState(null)
          const [lastMatchedText, setLastMatchedText] = React.useState('')
          const focusRef = React.useRef(null)

          const abortInFlight = React.useCallback(() => {
            runIdRef.current += 1
            if (abortRef.current) {
              abortRef.current.abort()
              abortRef.current = null
            }
          }, [])

          const endWorkflow = React.useCallback(() => {
            abortInFlight()
            openStore.set(false)
            if (typeof window !== 'undefined') {
              window.setTimeout(() => {
                const launcher = document.querySelector('[data-wq-launcher="true"]')
                if (launcher && typeof launcher.focus === 'function') launcher.focus({ preventScroll: true })
              }, 0)
            }
          }, [abortInFlight])

          React.useEffect(() => {
            aliveRef.current = true
            const controller = new AbortController()
            requestJson('status', { method: 'GET', signal: controller.signal })
              .then((payload) => {
                if (!aliveRef.current) return
                setStatus({
                  loading: false,
                  count: payload.bank && typeof payload.bank.uniqueQuestions === 'number' ? payload.bank.uniqueQuestions : 0,
                  tone: 'ok',
                })
              })
              .catch((requestError) => {
                if (!aliveRef.current || (requestError && requestError.name === 'AbortError')) return
                setStatus({ loading: false, count: 0, tone: 'err' })
              })
            return () => {
              aliveRef.current = false
              runIdRef.current += 1
              controller.abort()
              if (abortRef.current) abortRef.current.abort()
            }
          }, [])

          React.useEffect(() => {
            if (panelRef.current) panelRef.current.focus({ preventScroll: true })
            const onKeyDown = (event) => {
              const target = event.target
              const editing = target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')
              if (event.key === 'Escape' && !editing) {
                event.preventDefault()
                endWorkflow()
              }
            }
            window.addEventListener('keydown', onKeyDown)
            return () => window.removeEventListener('keydown', onKeyDown)
          }, [endWorkflow])

          React.useEffect(() => {
            if (phase === 'result' && focusRef.current) {
              focusRef.current.focus({ preventScroll: true })
            }
          }, [phase])

          function resetResult() {
            setError(null)
            setNotice(null)
            setOcrText('')
            setMatchResult(null)
            setSelectedCandidate(0)
            setOcrMs(null)
            setMatchMs(null)
            setRematching(false)
            setLastMatchedText('')
          }

          async function recognizeAndMatch(imageDataUrl, runId, controller) {
            setPhase('working')
            setWorkStep('ocr')
            const ocr = await requestJson('ocr', {
              method: 'POST',
              signal: controller.signal,
              body: JSON.stringify({ imageDataUrl }),
            })
            if (runId !== runIdRef.current) return
            const text = typeof ocr.text === 'string' ? ocr.text : ''
            setOcrText(text)
            setOcrMs(typeof ocr.durationMs === 'number' ? ocr.durationMs : null)
            if (text.trim() === '') throw localQuizError('emptyOcr')

            setWorkStep('match')
            const match = await requestJson('match', {
              method: 'POST',
              signal: controller.signal,
              body: JSON.stringify({ ocrText: text }),
            })
            if (runId !== runIdRef.current) return
            setMatchResult(match)
            setLastMatchedText(text.trim())
            setSelectedCandidate(0)
            setMatchMs(typeof match.durationMs === 'number' ? match.durationMs : null)
            setPhase('result')
          }

          async function beginCapture() {
            abortInFlight()
            const runId = runIdRef.current
            abortRef.current = null
            const controller = new AbortController()
            abortRef.current = controller
            resetResult()
            setPhase('selecting')
            try {
              const screenshot = await requestJson('screenshot', {
                method: 'POST',
                signal: controller.signal,
                body: JSON.stringify({ hint: translate('captureHint') }),
              })
              if (runId !== runIdRef.current) return
              if (typeof screenshot.imageDataUrl !== 'string' || screenshot.imageDataUrl === '') {
                throw localQuizError('readFailed')
              }
              await recognizeAndMatch(screenshot.imageDataUrl, runId, controller)
            } catch (requestError) {
              if (runId !== runIdRef.current || (requestError && requestError.name === 'AbortError')) return
              const quizError = toQuizError(requestError)
              if (quizError.kind === 'http' && quizError.serverCode === 'screenshot-cancelled') {
                setPhase('idle')
                setNotice('captureCancelled')
                return
              }
              setPhase('idle')
              setError(quizError)
            }
          }

          async function onFileChange(event) {
            const input = event.target
            const file = input.files && input.files[0] ? input.files[0] : null
            input.value = ''
            if (!file) return
            if (file.type !== 'image/png' && file.type !== 'image/jpeg') {
              setPhase('idle')
              setError({ kind: 'local', code: 'imageType' })
              return
            }
            if (file.size > MAX_IMAGE_BYTES) {
              setPhase('idle')
              setError({ kind: 'local', code: 'imageTooLarge' })
              return
            }

            abortInFlight()
            const runId = runIdRef.current
            const controller = new AbortController()
            abortRef.current = controller
            resetResult()
            setPhase('working')
            setWorkStep('ocr')
            try {
              const dataUrl = await blobToDataUrl(file)
              if (runId !== runIdRef.current) return
              await recognizeAndMatch(dataUrl, runId, controller)
            } catch (requestError) {
              if (runId !== runIdRef.current || (requestError && requestError.name === 'AbortError')) return
              setPhase('idle')
              setError(toQuizError(requestError))
            }
          }

          async function rematch() {
            const text = ocrText.trim()
            if (text === '') {
              setError({ kind: 'local', code: 'emptyText' })
              return
            }
            abortInFlight()
            const runId = runIdRef.current
            const controller = new AbortController()
            abortRef.current = controller
            setRematching(true)
            setError(null)
            try {
              const match = await requestJson('match', {
                method: 'POST',
                signal: controller.signal,
                body: JSON.stringify({ ocrText: text }),
              })
              if (runId !== runIdRef.current) return
              setMatchResult(match)
              setLastMatchedText(text)
              setSelectedCandidate(0)
              setMatchMs(typeof match.durationMs === 'number' ? match.durationMs : null)
            } catch (requestError) {
              if (runId !== runIdRef.current || (requestError && requestError.name === 'AbortError')) return
              setError(toQuizError(requestError))
            } finally {
              if (runId === runIdRef.current) setRematching(false)
            }
          }

          const candidates = matchResult && Array.isArray(matchResult.candidates) ? matchResult.candidates : []
          const selected = candidates.length > 0 && selectedCandidate < candidates.length ? candidates[selectedCandidate] : null
          const dirty = matchResult !== null && ocrText.trim() !== lastMatchedText.trim()
          const statusText = status.loading
            ? translate('statusLoading')
            : status.tone === 'err'
              ? translate('statusFailed')
              : translate('statusReady', { count: status.count })
          const busy = phase === 'selecting' || phase === 'working'

          const header = h(
            'header',
            { className: 'wq-header' },
            h(
              'div',
              { className: 'wq-brand' },
              h(QuizMark, { size: 23 }),
              h(
                'div',
                { style: { minWidth: 0 } },
                h('div', { id: 'wq-title', className: 'wq-title' }, translate('title')),
                h('div', { className: 'wq-subtitle' }, translate('subtitle')),
              ),
            ),
            h(
              'button',
              { type: 'button', className: 'wq-end', onClick: endWorkflow, 'aria-label': translate('end'), title: translate('end') },
              translate('end'),
            ),
          )

          const statusRow = h(
            'div',
            { className: 'wq-status', role: 'status', 'aria-live': 'polite' },
            h('span', { className: 'wq-dot', 'data-tone': status.tone, 'aria-hidden': true }),
            h('span', null, statusText),
          )

          const errorRow = error === null
            ? null
            : h('div', { className: 'wq-error', role: 'alert' }, errorText(error, translate))
          const noticeRow = notice === null || error !== null
            ? null
            : h('div', { className: 'wq-notice', role: 'status' }, translate(`notice.${notice}`))

          let body = null

          if (phase === 'idle') {
            body = h(
              React.Fragment,
              null,
              errorRow,
              noticeRow,
              h(
                'div',
                { className: 'wq-card' },
                h('p', { className: 'wq-intro-title' }, translate('introTitle')),
                h('p', { className: 'wq-intro-text' }, translate('intro')),
                h(
                  'ol',
                  { className: 'wq-flow', 'aria-hidden': true },
                  [translate('flowShot'), translate('flowOcr'), translate('flowMatch')].map((label, index) =>
                    h(
                      'li',
                      { className: 'wq-flow-item', key: label },
                      h('span', { className: 'wq-flow-index' }, index + 1),
                      h('span', null, label),
                    ),
                  ),
                ),
                h(
                  'div',
                  { className: 'wq-actions' },
                  h('button', { type: 'button', className: 'wq-btn wq-btn-primary', onClick: beginCapture, disabled: busy }, translate('screenshot')),
                  h('button', { type: 'button', className: 'wq-btn wq-btn-secondary', onClick: () => fileInputRef.current && fileInputRef.current.click(), disabled: busy }, translate('chooseImage')),
                ),
                h('p', { className: 'wq-hint' }, translate('privacy')),
              ),
            )
          } else if (phase === 'selecting') {
            body = h(
              React.Fragment,
              null,
              errorRow,
              h(
                'div',
                { className: 'wq-card wq-progress', role: 'status', 'aria-live': 'polite' },
                h('div', { className: 'wq-progress-title' }, h('span', { className: 'wq-spinner', 'aria-hidden': true }), translate('selecting')),
                h('p', { className: 'wq-caption' }, translate('selectingHint')),
              ),
            )
          } else if (phase === 'working') {
            const isOcr = workStep === 'ocr'
            body = h(
              React.Fragment,
              null,
              h(
                'div',
                { className: 'wq-card wq-progress', role: 'status', 'aria-live': 'polite', 'aria-busy': true },
                h(
                  'div',
                  { className: 'wq-progress-title' },
                  h('span', { className: 'wq-spinner', 'aria-hidden': true }),
                  isOcr ? translate('workingOcr') : translate('workingMatch'),
                ),
                h(
                  'ol',
                  { className: 'wq-steps' },
                  h(
                    'li',
                    { className: 'wq-step', 'data-state': isOcr ? 'active' : 'done' },
                    h('span', { className: 'wq-step-index', 'aria-hidden': true }, '1'),
                    translate('stageOcr'),
                  ),
                  h(
                    'li',
                    { className: 'wq-step', 'data-state': isOcr ? 'pending' : 'active' },
                    h('span', { className: 'wq-step-index', 'aria-hidden': true }, '2'),
                    translate('stageMatch'),
                  ),
                ),
              ),
            )
          } else {
            const confidenceKey = selected ? `confidence.${selected.confidence}` : ''
            const confidenceLabel = selected ? translate(confidenceKey) : ''
            const answerCard = selected
              ? h(
                  'div',
                  {
                    ref: focusRef,
                    tabIndex: -1,
                    className: 'wq-answer-card',
                    'aria-live': 'polite',
                    'data-stale': dirty ? 'true' : undefined,
                  },
                  h(
                    'div',
                    { className: 'wq-answer-head' },
                    h('span', { className: 'wq-eyebrow' }, translate('answer')),
                    h('span', { className: 'wq-chip', 'data-confidence': selected.confidence }, `${confidenceLabel} · ${Math.round(selected.score * 100)}%`),
                  ),
                  h('div', { className: 'wq-answer' }, selected.answer),
                  h(
                    'div',
                    { className: 'wq-matched' },
                    h('span', { className: 'wq-matched-label' }, translate('matchedQuestion')),
                    h('span', null, selected.question),
                  ),
                  dirty ? h('p', { className: 'wq-low', role: 'status' }, translate('stale')) : null,
                  selected.confidence === 'low' ? h('p', { className: 'wq-low' }, translate('lowConfidence')) : null,
                )
              : h('div', { ref: focusRef, tabIndex: -1, className: 'wq-info' }, translate('noCandidates'))

            const candidateSection = candidates.length > 1
              ? h(
                  'div',
                  { className: 'wq-section' },
                  h('div', { className: 'wq-section-title' }, translate('candidates')),
                  h('p', { className: 'wq-section-hint' }, translate('candidatesHint')),
                  h(
                    'div',
                    { className: 'wq-candidate-list' },
                    candidates.map((candidate, index) =>
                      h(
                        'button',
                        {
                          key: `${candidate.line}-${candidate.question}`,
                          type: 'button',
                          className: 'wq-candidate',
                          'aria-pressed': index === selectedCandidate,
                          onClick: () => setSelectedCandidate(index),
                        },
                        h('span', { className: 'wq-candidate-score' }, `${Math.round(candidate.score * 100)}%`),
                        h(
                          'span',
                          { className: 'wq-candidate-body' },
                          h('span', { className: 'wq-candidate-answer' }, candidate.answer),
                          h('span', { className: 'wq-candidate-question' }, candidate.question),
                        ),
                      ),
                    ),
                  ),
                )
              : null

            const ocrSection = h(
              'div',
              { className: 'wq-section' },
              h('label', { htmlFor: 'wq-ocr-text', className: 'wq-section-title' }, translate('ocrTextLabel')),
              h('textarea', {
                id: 'wq-ocr-text',
                className: 'wq-textarea',
                rows: Math.min(8, Math.max(3, ocrText.split(/\r?\n/).length)),
                value: ocrText,
                placeholder: translate('ocrPlaceholder'),
                spellCheck: false,
                disabled: rematching,
                onChange: (event) => setOcrText(event.target.value),
              }),
              h(
                'div',
                { className: 'wq-inline-actions' },
                h(
                  'button',
                  { type: 'button', className: 'wq-btn wq-btn-secondary wq-btn-small', onClick: rematch, disabled: rematching || ocrText.trim() === '' },
                  rematching ? translate('rematching') : translate('rematch'),
                ),
              ),
            )

            const perf = ocrMs === null && matchMs === null
              ? null
              : h('p', { className: 'wq-perf' }, translate('perf', { ocr: ocrMs === null ? '—' : Math.round(ocrMs), match: matchMs === null ? '—' : matchMs }))

            body = h(
              React.Fragment,
              null,
              errorRow,
              answerCard,
              h(
                'div',
                { className: 'wq-actions' },
                h('button', { type: 'button', className: 'wq-btn wq-btn-primary', onClick: beginCapture, disabled: busy }, translate('next')),
                h('button', { type: 'button', className: 'wq-btn wq-btn-secondary', onClick: () => fileInputRef.current && fileInputRef.current.click(), disabled: busy }, translate('chooseImage')),
              ),
              ocrSection,
              candidateSection,
              perf,
            )
          }

          return h(
            'section',
            {
              ref: panelRef,
              className: 'wq-panel',
              role: 'dialog',
              'aria-modal': 'false',
              'aria-labelledby': 'wq-title',
              'aria-busy': busy,
              tabIndex: -1,
              'data-wisdom-quiz': 'panel',
            },
            h('style', null, CSS),
            header,
            h(
              'div',
              { className: 'wq-body' },
              statusRow,
              body,
              h('input', {
                ref: fileInputRef,
                type: 'file',
                accept: 'image/png,image/jpeg',
                style: { display: 'none' },
                'aria-hidden': true,
                tabIndex: -1,
                onChange: onFileChange,
              }),
            ),
          )
        }

        ctx.effect(
          () => ctx.locale.register(NS, { zh: ZH, en: EN }),
          'wisdom-quiz: client dictionaries',
        )

        ctx.slots.inject('sidebar.footer.action', () =>
          ctx.slots.register(
            {
              name: 'sidebar.footer.action',
              id: 'wisdom-quiz-launcher',
              order: -20,
              label: () => t('launcher'),
            },
            Launcher,
          ),
        )

        ctx.slots.inject('shell.overlay', () => {
          function OverlaySeat() {
            const open = React.useSyncExternalStore(subscribeOpen, getOpen, getOpen)
            React.useSyncExternalStore(subscribeLocale, getLocale, getLocale)
            return open ? h(Panel) : null
          }
          return ctx.slots.register(
            {
              name: 'shell.overlay',
              id: 'wisdom-quiz-panel',
              order: 45,
              label: () => t('title'),
            },
            OverlaySeat,
          )
        })
      },
    }
  },
})
