/**
 * Question-bank parsing and local character n-gram vector matching.
 *
 * No model, network request, or native dependency is involved. The index is
 * built once per plugin activation and is small enough (hundreds of entries)
 * to stay in memory for the lifetime of the Host process.
 */

const QUESTION_GAP = /[ \t\u3000]{2,}/;
const HARD_GAP = /[\t\u3000]/;
const NUMBER_PREFIX = /^\s*(\d+)\s*[、.．:：]\s*(.*)$/;
const IGNORED_CHARACTERS = /[\s\p{P}\p{S}]+/gu;

/** Normalize text for matching only; display always keeps the original text. */
export function normalizeText(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(IGNORED_CHARACTERS, '');
}

/**
 * Parse the supplied TXT question bank.
 *
 * Each non-empty line has the form `number、question<gap>answer`. A gap is a
 * run of at least two spaces (or a tab / ideographic space); a few entries in
 * the source use one ASCII space, which is accepted as a fallback. Several
 * questions themselves contain single spaces, so a single space is split only
 * when no wider gap exists.
 */
export function parseQuestionBank(source) {
  const text = String(source ?? '').replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/);
  const rows = [];
  const skipped = [];

  for (let index = 0; index < lines.length; index += 1) {
    const raw = lines[index].trim();
    if (raw === '') continue;
    const record = NUMBER_PREFIX.exec(raw);
    if (record === null) {
      skipped.push({ line: index + 1, reason: 'missing-number', text: raw.slice(0, 120) });
      continue;
    }

    const body = record[2];
    const gap = QUESTION_GAP.exec(body) ?? HARD_GAP.exec(body);
    let question;
    let answer;
    if (gap !== null) {
      question = body.slice(0, gap.index);
      answer = body.slice(gap.index + gap[0].length);
    } else {
      const single = body.indexOf(' ');
      if (single < 0) {
        skipped.push({ line: index + 1, reason: 'missing-answer-separator', text: raw.slice(0, 120) });
        continue;
      }
      question = body.slice(0, single);
      answer = body.slice(single + 1);
    }

    question = question.trim();
    answer = answer.trim();
    const normalized = normalizeText(question);
    if (question === '' || answer === '' || normalized === '') {
      skipped.push({ line: index + 1, reason: 'empty-question-or-answer', text: raw.slice(0, 120) });
      continue;
    }
    rows.push({
      number: Number(record[1]),
      line: index + 1,
      question,
      answer,
      normalized,
    });
  }

  return { rows, skipped, lineCount: lines.length };
}

function featureCounts(normalized) {
  const characters = Array.from(normalized);
  const counts = new Map();
  const add = (term) => counts.set(term, (counts.get(term) ?? 0) + 1);
  for (const character of characters) add(`1:${character}`);
  for (let index = 0; index < characters.length - 1; index += 1) {
    add(`2:${characters[index]}${characters[index + 1]}`);
  }
  return counts;
}

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

/** Turn arbitrary OCR output into bounded, deduplicated candidate windows. */
function queryWindows(text) {
  const rawLines = String(text ?? '')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .slice(0, 120);
  const normalizedLines = rawLines
    .map(line => normalizeText(line).slice(0, 400))
    .filter(Boolean);
  const windows = [];
  const seen = new Set();
  const add = (value) => {
    const normalized = normalizeText(value);
    if (normalized.length < 1 || seen.has(normalized)) return;
    seen.add(normalized);
    windows.push(normalized);
  };

  add(text);
  for (let start = 0; start < normalizedLines.length && windows.length < 260; start += 1) {
    for (let size = 1; size <= 3 && start + size <= normalizedLines.length; size += 1) {
      add(normalizedLines.slice(start, start + size).join(''));
    }
  }
  return windows;
}

export class QuestionIndex {
  constructor(parsed) {
    this.totalLines = parsed.rows.length;
    this.skipped = parsed.skipped;
    this.rows = [];
    const seen = new Set();
    let duplicateCount = 0;
    for (const row of parsed.rows) {
      if (seen.has(row.normalized)) {
        duplicateCount += 1;
        continue;
      }
      seen.add(row.normalized);
      this.rows.push(row);
    }
    this.duplicateCount = duplicateCount;
    this.uniqueCount = this.rows.length;

    const documentFrequency = new Map();
    for (const row of this.rows) {
      for (const term of new Set(featureCounts(row.normalized).keys())) {
        documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1);
      }
    }

    this.idf = new Map();
    const documentCount = this.rows.length;
    for (const [term, frequency] of documentFrequency) {
      this.idf.set(term, Math.log((documentCount + 1) / (frequency + 1)) + 1);
    }

    this.docNorms = new Float64Array(documentCount);
    this.docWeightSums = new Float64Array(documentCount);
    this.postings = new Map();
    for (let docIndex = 0; docIndex < documentCount; docIndex += 1) {
      const counts = featureCounts(this.rows[docIndex].normalized);
      let squaredNorm = 0;
      let weightSum = 0;
      for (const [term, count] of counts) {
        const weight = count * (this.idf.get(term) ?? 1);
        squaredNorm += weight * weight;
        weightSum += weight;
        let list = this.postings.get(term);
        if (list === undefined) {
          list = [];
          this.postings.set(term, list);
        }
        list.push(docIndex, weight);
      }
      this.docNorms[docIndex] = Math.sqrt(squaredNorm) || 1;
      this.docWeightSums[docIndex] = weightSum || 1;
    }
  }

  /**
   * Match OCR text to the bank using TF-IDF character unigram/bigram vectors.
   * Each candidate gets the best blend of cosine similarity and document-vector
   * coverage across the full OCR text, individual lines, and short line windows.
   */
  match(text, options = {}) {
    const topK = clamp(Number(options.topK) || 5, 1, 20);
    const minimumScore = Number.isFinite(options.minimumScore) ? options.minimumScore : 0;
    const windows = queryWindows(text);
    if (windows.length === 0 || this.rows.length === 0) {
      return { candidates: [], windows: 0, durationMs: 0 };
    }

    const documentCount = this.rows.length;
    const bestScores = new Float64Array(documentCount);
    const bestCosine = new Float64Array(documentCount);
    const bestCoverage = new Float64Array(documentCount);
    const bestWindow = new Int32Array(documentCount).fill(-1);
    const dot = new Float64Array(documentCount);
    const coverage = new Float64Array(documentCount);
    const touched = new Int32Array(documentCount);
    const mark = new Int32Array(documentCount).fill(-1);

    for (let windowIndex = 0; windowIndex < windows.length; windowIndex += 1) {
      const counts = featureCounts(windows[windowIndex]);
      const queryTerms = [];
      let squaredNorm = 0;
      for (const [term, count] of counts) {
        const weight = count * (this.idf.get(term) ?? 1);
        if (!this.postings.has(term)) continue;
        queryTerms.push(term, weight);
        squaredNorm += weight * weight;
      }
      if (queryTerms.length === 0) continue;
      const queryNorm = Math.sqrt(squaredNorm) || 1;
      let touchedCount = 0;
      for (let termIndex = 0; termIndex < queryTerms.length; termIndex += 2) {
        const term = queryTerms[termIndex];
        const queryWeight = queryTerms[termIndex + 1];
        const posting = this.postings.get(term);
        for (let postingIndex = 0; postingIndex < posting.length; postingIndex += 2) {
          const docIndex = posting[postingIndex];
          if (mark[docIndex] !== windowIndex) {
            mark[docIndex] = windowIndex;
            dot[docIndex] = 0;
            coverage[docIndex] = 0;
            touched[touchedCount] = docIndex;
            touchedCount += 1;
          }
          const documentWeight = posting[postingIndex + 1];
          dot[docIndex] += queryWeight * documentWeight;
          coverage[docIndex] += documentWeight;
        }
      }

      for (let touchedIndex = 0; touchedIndex < touchedCount; touchedIndex += 1) {
        const docIndex = touched[touchedIndex];
        const docNorm = this.docNorms[docIndex];
        const cosine = dot[docIndex] / (queryNorm * docNorm);
        const covered = coverage[docIndex] / this.docWeightSums[docIndex];
        const score = 0.5 * cosine + 0.5 * covered;
        if (score > bestScores[docIndex]) {
          bestScores[docIndex] = score;
          bestCosine[docIndex] = cosine;
          bestCoverage[docIndex] = covered;
          bestWindow[docIndex] = windowIndex;
        }
      }
    }

    const ranked = [];
    for (let docIndex = 0; docIndex < documentCount; docIndex += 1) {
      if (bestScores[docIndex] >= minimumScore) ranked.push(docIndex);
    }
    ranked.sort((left, right) => {
      const difference = bestScores[right] - bestScores[left];
      if (Math.abs(difference) > 1e-12) return difference;
      return this.rows[left].line - this.rows[right].line;
    });

    const candidates = ranked.slice(0, topK).map((docIndex) => {
      const row = this.rows[docIndex];
      const score = Math.round(bestScores[docIndex] * 1000) / 1000;
      return {
        number: row.number,
        line: row.line,
        question: row.question,
        answer: row.answer,
        score,
        cosine: Math.round(bestCosine[docIndex] * 1000) / 1000,
        coverage: Math.round(bestCoverage[docIndex] * 1000) / 1000,
        confidence: confidenceFor(score),
        matchedWindow: windows[bestWindow[docIndex]]?.slice(0, 160) ?? '',
      };
    });

    return {
      candidates,
      windows: windows.length,
      durationMs: 0,
    };
  }
}

/** Three coarse confidence bands; scores are deliberately conservative. */
export function confidenceFor(score) {
  if (score >= 0.62) return 'high';
  if (score >= 0.44) return 'medium';
  return 'low';
}

export function buildIndex(source) {
  const parsed = parseQuestionBank(source);
  return new QuestionIndex(parsed);
}
