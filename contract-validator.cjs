var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// vendor/reedance/main/validation.ts
var validation_exports = {};
__export(validation_exports, {
  extendDraftOnlyFields: () => extendDraftOnlyFields,
  extendHighlights: () => extendHighlights,
  findForbiddenKeys: () => findForbiddenKeys,
  formatIssues: () => formatIssues,
  normalizeAnswer: () => normalizeAnswer,
  normalizeKey: () => normalizeKey,
  parseStrictJson: () => parseStrictJson,
  validateContentSemantics: () => validateContentSemantics,
  validateDraftStructure: () => validateDraftStructure,
  validateLessonSemantics: () => validateLessonSemantics,
  validateLessonStructure: () => validateLessonStructure,
  validateStoryTiming: () => validateStoryTiming
});
module.exports = __toCommonJS(validation_exports);
var import_node_fs = __toESM(require("node:fs"));
var import_node_path = __toESM(require("node:path"));
var import__ = __toESM(require("ajv/dist/2020"));
var import_ajv_formats = __toESM(require("ajv-formats"));

// vendor/reedance/shared/types.ts
var SUPPORTED_LANGUAGES = ["en", "es", "ko", "tr", "de", "fr", "ru"];

// vendor/reedance/shared/highlights.ts
var HIGHLIGHT_KINDS = ["vocabulary", "grammar", "idioms", "sentences"];
var HIGHLIGHT_REF = {
  vocabulary: "lexemeId",
  grammar: "grammarId",
  idioms: "idiomId",
  sentences: "sentenceId"
};
function highlightRef(kind, entry) {
  return entry[HIGHLIGHT_REF[kind]] ?? "";
}
function itemIds(content, kind) {
  if (kind === "vocabulary") return content.vocabulary.map((word) => word.lexemeId);
  return content[kind].map((item) => item.id);
}

// vendor/reedance/main/validation.ts
var ajv = null;
var draftValidator = null;
var lessonValidator = null;
function contractsDir() {
  const override = process.env.REEDANCE_CONTRACTS_DIR;
  if (override) return override;
  return import_node_path.default.join(__dirname, "contracts");
}
function loadSchema(name) {
  const file = import_node_path.default.join(contractsDir(), name);
  return JSON.parse(import_node_fs.default.readFileSync(file, "utf8"));
}
var LANGUAGE_PREFIX_PATTERN = `(?:${SUPPORTED_LANGUAGES.join("|")})`;
var LANGUAGE_ALTERNATION = /\^\(\?:en\|es\|ko(?:\|[a-z]{2,3})*\)/g;
function extendContractLanguages(schema) {
  const visit = (node) => {
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (!node || typeof node !== "object") return;
    const record = node;
    for (const [key, value] of Object.entries(record)) {
      if (key === "enum" && Array.isArray(value) && ["en", "es", "ko"].every((lang) => value.includes(lang))) {
        record[key] = [.../* @__PURE__ */ new Set([...value, ...SUPPORTED_LANGUAGES])];
        continue;
      }
      if (typeof value === "string") {
        const widened = value.replace(LANGUAGE_ALTERNATION, `^${LANGUAGE_PREFIX_PATTERN}`);
        if (widened !== value) {
          record[key] = widened;
          continue;
        }
      }
      visit(value);
    }
  };
  visit(schema);
  return schema;
}
function newAjv() {
  const instance = new import__.default({
    allErrors: true,
    strict: false,
    allowUnionTypes: true,
    validateFormats: true
  });
  (0, import_ajv_formats.default)(instance);
  return instance;
}
function extendDraftOnlyFields(lessonSchema) {
  const defs = lessonSchema.$defs;
  const grammar = defs?.grammarItem;
  if (grammar?.properties) {
    const published = grammar.properties.lineIds ?? {};
    grammar.properties.lineIds = {
      type: "array",
      maxItems: typeof published.maxItems === "number" ? published.maxItems : 50,
      uniqueItems: true,
      items: { $ref: "#/$defs/id" }
    };
  }
  const word = defs?.word;
  for (const kind of ["synonyms", "antonyms"]) {
    const list = word?.properties?.[kind];
    if (list) word.properties[kind] = { ...list, minItems: 0 };
  }
  return lessonSchema;
}
function extendHighlights(lessonSchema) {
  const properties = lessonSchema.properties;
  if (!properties || properties.highlights) return lessonSchema;
  const file = import_node_path.default.join(contractsDir(), "lesson-highlights.fragment.json");
  if (!import_node_fs.default.existsSync(file)) return lessonSchema;
  const fragment = JSON.parse(import_node_fs.default.readFileSync(file, "utf8"));
  Object.assign(properties, fragment.properties);
  const defs = lessonSchema.$defs ??= {};
  for (const [key, value] of Object.entries(fragment.$defs)) {
    if (!(key in defs)) defs[key] = value;
  }
  return lessonSchema;
}
function extendDraftHighlights(draftSchema, draftLesson) {
  const properties = draftSchema.properties;
  const lessonDefs = draftLesson.$defs;
  if (properties && !properties.highlights && lessonDefs?.highlights) {
    properties.highlights = { $ref: "urn:reedance:lesson:v1#/$defs/highlights" };
  }
  return draftSchema;
}
function ensureAjv() {
  if (ajv) return;
  const lessonInstance = newAjv();
  const lessonSchema = extendHighlights(extendContractLanguages(loadSchema("lesson.schema.json")));
  lessonInstance.addSchema(lessonSchema, "urn:reedance:lesson:v1");
  lessonValidator = lessonInstance.getSchema("urn:reedance:lesson:v1") ?? lessonInstance.compile(lessonSchema);
  const draftInstance = newAjv();
  const draftLesson = extendHighlights(extendDraftOnlyFields(extendContractLanguages(loadSchema("lesson.schema.json"))));
  const draftSchema = extendDraftHighlights(extendContractLanguages(loadSchema("draft.schema.json")), draftLesson);
  draftInstance.addSchema(draftLesson, "urn:reedance:lesson:v1");
  draftInstance.addSchema(draftSchema, "urn:reedance:draft:v1");
  draftValidator = draftInstance.getSchema("urn:reedance:draft:v1") ?? draftInstance.compile(draftSchema);
  ajv = lessonInstance;
}
function ajvIssues(errors, root) {
  if (!errors) return [];
  return errors.map((error) => {
    const location = error.instancePath ? `${root}${error.instancePath}` : root;
    const extra = error.params && Object.keys(error.params).length ? ` (${JSON.stringify(error.params)})` : "";
    return {
      path: location,
      message: `${error.message ?? "is invalid"}${extra}`,
      severity: "error"
    };
  });
}
function validateDraftStructure(value) {
  ensureAjv();
  const ok = draftValidator(value);
  if (ok) return [];
  return ajvIssues(draftValidator.errors, "$");
}
function validateLessonStructure(value) {
  ensureAjv();
  const ok = lessonValidator(value);
  if (ok) return [];
  return ajvIssues(lessonValidator.errors, "$");
}
function normalizeKey(value) {
  return value.normalize("NFC").toLowerCase().trim();
}
function normalizeAnswer(value) {
  return value.normalize("NFC").trim().toLowerCase().replace(/[.!?,…]+$/u, "").trim();
}
var ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
var LEXEME_RE = new RegExp(`^${LANGUAGE_PREFIX_PATTERN}:[a-z0-9]+(?:-[a-z0-9]+)*$`);
function duplicateIds(prefix, items) {
  const seen = /* @__PURE__ */ new Set();
  const issues = [];
  items.forEach((item, index) => {
    if (seen.has(item.id)) {
      issues.push({ path: `${prefix}[${index}].id`, message: `duplicate id "${item.id}"`, severity: "error" });
    }
    seen.add(item.id);
  });
  return issues;
}
function isCellObject(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function validateContentSemantics(content) {
  const issues = [];
  const lang = content.targetLanguage;
  const lineIds = new Set(content.lyrics.map((line) => line.id));
  const lexemeIds = /* @__PURE__ */ new Set();
  issues.push(...duplicateIds("lyrics", content.lyrics));
  issues.push(...duplicateIds("grammar", content.grammar));
  issues.push(...duplicateIds("idioms", content.idioms));
  issues.push(...duplicateIds("sentences", content.sentences));
  issues.push(...duplicateIds("questions", content.questions));
  const foreignLines = /* @__PURE__ */ new Map();
  content.lyrics.forEach((line, index) => {
    if (line.language !== void 0) {
      if (typeof line.language !== "string" || !/^[a-z]{2,3}$/.test(line.language)) {
        issues.push({ path: `lyrics[${index}].language`, message: "language must be a 2\u20133 letter lowercase ISO code", severity: "error" });
      } else if (line.language === lang) {
        issues.push({
          path: `lyrics[${index}].language`,
          message: `language "${line.language}" equals the song language; omit the field`,
          severity: "warning"
        });
      } else {
        foreignLines.set(line.id, line.language);
      }
    }
  });
  const foreignLink = (path2, lineId, what) => {
    if (!lineId || !foreignLines.has(lineId)) return;
    issues.push({
      path: path2,
      message: `${what} points to line "${lineId}", which is in another language (${foreignLines.get(lineId)}) and must not be taught`,
      severity: "error"
    });
  };
  content.lyrics.forEach((line, index) => {
    if (!ID_RE.test(line.id)) {
      issues.push({ path: `lyrics[${index}].id`, message: `line id "${line.id}" is not a valid slug`, severity: "error" });
    }
    if (line.tokens.length === 0) {
      issues.push({ path: `lyrics[${index}].tokens`, message: "a line needs at least one token", severity: "error" });
    }
    const joined = line.tokens.map((token) => token.surface).join(" ").replace(/\s+/g, " ").trim();
    const text = line.text.replace(/\s+/g, " ").trim();
    if (joined && text && joined.toLocaleLowerCase() !== text.toLocaleLowerCase()) {
      issues.push({
        path: `lyrics[${index}].tokens`,
        message: "token surfaces do not reconstruct the line text; check for a missing or extra token",
        severity: "warning"
      });
    }
  });
  if (content.story) {
    const draftPages = content.story.pages;
    const storySeen = /* @__PURE__ */ new Map();
    draftPages.forEach(
      (page, pageIndex) => (Array.isArray(page.lines) ? page.lines : []).forEach((line) => {
        if (typeof line.id !== "string") return;
        const first = storySeen.get(line.id);
        if (first !== void 0 && first !== pageIndex) {
          issues.push({
            path: `story.pages[${pageIndex}]`,
            message: `story line id "${line.id}" is also used on page ${first + 1}; story line ids must be unique across the story for narration sync`,
            severity: "warning"
          });
        } else if (first === void 0) storySeen.set(line.id, pageIndex);
      })
    );
    draftPages.forEach((page, pageIndex) => {
      if (page.id !== void 0 && !ID_RE.test(page.id)) {
        issues.push({ path: `story.pages[${pageIndex}].id`, message: `page id "${page.id}" is not a valid slug`, severity: "error" });
      }
      const namedLines = page.lines.filter((line) => line.id !== void 0);
      issues.push(...duplicateIds(`story.pages[${pageIndex}].lines`, namedLines));
      page.lines.forEach((line, lineIndex) => {
        const path2 = `story.pages[${pageIndex}].lines[${lineIndex}]`;
        if (line.id !== void 0 && !ID_RE.test(line.id)) {
          issues.push({ path: `${path2}.id`, message: `story line id "${line.id}" is not a valid slug`, severity: "error" });
        }
        const glosses = line.tokens ?? line.words ?? [];
        const joined = glosses.map((gloss) => gloss.surface ?? gloss.text ?? "").join(" ").replace(/\s+/g, " ").trim();
        const text = line.text.replace(/\s+/g, " ").trim();
        if (joined && text && joined.toLocaleLowerCase() !== text.toLocaleLowerCase()) {
          issues.push({
            path: `${path2}.tokens`,
            message: "token surfaces do not reconstruct the story line text; check for a missing or extra token",
            severity: "warning"
          });
        }
      });
    });
  }
  content.vocabulary.forEach((word, index) => {
    if (!LEXEME_RE.test(word.lexemeId)) {
      issues.push({ path: `vocabulary[${index}].lexemeId`, message: `lexemeId "${word.lexemeId}" must look like "${lang}:slug"`, severity: "error" });
    }
    if (!word.lexemeId.startsWith(`${lang}:`)) {
      issues.push({ path: `vocabulary[${index}].lexemeId`, message: `lexemeId prefix must match targetLanguage "${lang}"`, severity: "error" });
    }
    if (lexemeIds.has(word.lexemeId)) {
      issues.push({ path: `vocabulary[${index}].lexemeId`, message: `duplicate lexemeId "${word.lexemeId}"`, severity: "error" });
    }
    lexemeIds.add(word.lexemeId);
    const expected = normalizeKey(word.lemma);
    if (word.normalizedKey !== expected) {
      issues.push({
        path: `vocabulary[${index}].normalizedKey`,
        message: `normalizedKey should be NFC/lowercase of the lemma ("${expected}")`,
        severity: "warning"
      });
    }
    if (word.tables) {
      word.tables.forEach((table, tableIndex) => validateTable(table, `vocabulary[${index}].tables[${tableIndex}]`, issues));
    }
  });
  content.lyrics.forEach((line, lineIndex) => {
    line.tokens.forEach((token, tokenIndex) => {
      if (!token.lexemeId) return;
      if (foreignLines.has(line.id)) {
        issues.push({
          path: `lyrics[${lineIndex}].tokens[${tokenIndex}].lexemeId`,
          message: `line is in another language (${foreignLines.get(line.id)}): its words are not taught, remove the lexemeId`,
          severity: "error"
        });
      }
      if (!lexemeIds.has(token.lexemeId)) {
        issues.push({
          path: `lyrics[${lineIndex}].tokens[${tokenIndex}].lexemeId`,
          message: `token references "${token.lexemeId}" which is not in vocabulary[]`,
          severity: "error"
        });
      }
    });
  });
  content.vocabulary.forEach((word, index) => {
    const self = normalizeKey(word.lemma);
    const seen = /* @__PURE__ */ new Map();
    for (const kind of ["synonyms", "antonyms"]) {
      (word[kind] ?? []).forEach((related, relatedIndex) => {
        const path2 = `vocabulary[${index}].${kind}[${relatedIndex}]`;
        const key = normalizeKey(related.text ?? "");
        if (!key) return;
        if (key === self) {
          issues.push({ path: `${path2}.text`, message: `"${related.text}" is the word itself; a word is not its own ${kind === "synonyms" ? "synonym" : "antonym"}`, severity: "error" });
        }
        const previous = seen.get(key);
        if (previous === kind) {
          issues.push({ path: `${path2}.text`, message: `"${related.text}" is listed twice in ${kind}`, severity: "error" });
        } else if (previous) {
          issues.push({ path: `${path2}.text`, message: `"${related.text}" cannot be both a synonym and an antonym of "${word.lemma}"`, severity: "error" });
        }
        seen.set(key, kind);
        if (related.lexemeId !== void 0) {
          if (!related.lexemeId.startsWith(`${lang}:`)) {
            issues.push({ path: `${path2}.lexemeId`, message: `lexemeId prefix must match targetLanguage "${lang}"`, severity: "error" });
          } else if (related.lexemeId === word.lexemeId) {
            issues.push({ path: `${path2}.lexemeId`, message: "a related word cannot link to the card itself", severity: "error" });
          } else if (!lexemeIds.has(related.lexemeId)) {
            issues.push({ path: `${path2}.lexemeId`, message: `"${related.lexemeId}" is not in vocabulary[]; link only words that have their own card, otherwise omit lexemeId`, severity: "error" });
          }
        }
      });
    }
  });
  content.grammar.forEach((item, index) => {
    if (item.conceptId && !LEXEME_RE.test(item.conceptId)) {
      issues.push({ path: `grammar[${index}].conceptId`, message: "conceptId must use the language-prefixed slug form", severity: "error" });
    }
    if (item.conceptId && !item.conceptId.startsWith(`${lang}:`)) {
      issues.push({ path: `grammar[${index}].conceptId`, message: `conceptId prefix must be "${lang}:"`, severity: "error" });
    }
    (item.tables ?? []).forEach((table, tableIndex) => validateTable(table, `grammar[${index}].tables[${tableIndex}]`, issues));
    (item.lineIds ?? []).forEach((lineId, linkIndex) => {
      if (!lineIds.has(lineId)) {
        issues.push({ path: `grammar[${index}].lineIds[${linkIndex}]`, message: `unknown line "${lineId}"`, severity: "error" });
      }
      foreignLink(`grammar[${index}].lineIds[${linkIndex}]`, lineId, "grammar card");
    });
  });
  content.vocabularyTables.forEach((table, index) => validateTable(table, `vocabularyTables[${index}]`, issues));
  const phrases = [
    { prefix: "idioms", list: content.idioms },
    { prefix: "sentences", list: content.sentences }
  ];
  for (const { prefix, list } of phrases) {
    list.forEach((phrase, index) => {
      if (phrase.lineId && !lineIds.has(phrase.lineId)) {
        issues.push({ path: `${prefix}[${index}].lineId`, message: `unknown line "${phrase.lineId}"`, severity: "error" });
      }
      foreignLink(`${prefix}[${index}].lineId`, phrase.lineId, prefix === "idioms" ? "idiom" : "sentence");
    });
  }
  content.questions.forEach((question, index) => {
    issues.push(...validateQuestion(question, `questions[${index}]`, lineIds, lexemeIds));
    foreignLink(`questions[${index}].lineId`, question.lineId, "question");
  });
  if (content.idAliases) {
    const seen = /* @__PURE__ */ new Set();
    content.idAliases.forEach((alias, index) => {
      if (alias.from === alias.to) {
        issues.push({ path: `idAliases[${index}]`, message: "alias source and target must differ", severity: "error" });
      }
      const key = `${alias.kind}:${alias.from}`;
      if (seen.has(key)) {
        issues.push({ path: `idAliases[${index}]`, message: `duplicate alias source "${alias.from}"`, severity: "error" });
      }
      seen.add(key);
      const targetExists = alias.kind === "lexeme" ? lexemeIds.has(alias.to) : alias.kind === "line" ? lineIds.has(alias.to) : alias.kind === "grammar" ? content.grammar.some((item) => item.id === alias.to) : alias.kind === "idiom" ? content.idioms.some((item) => item.id === alias.to) : content.sentences.some((item) => item.id === alias.to);
      if (!targetExists) {
        issues.push({ path: `idAliases[${index}].to`, message: `alias target "${alias.to}" does not exist in this version`, severity: "warning" });
      }
    });
  }
  issues.push(...validateHighlights(content, foreignLines));
  return issues;
}
function validateHighlights(content, foreignLines) {
  const issues = [];
  const highlights = content.highlights;
  if (highlights === void 0) return issues;
  if (!highlights || typeof highlights !== "object" || Array.isArray(highlights)) return issues;
  if (!HIGHLIGHT_KINDS.some((kind) => Array.isArray(highlights[kind]) && highlights[kind].length > 0)) {
    issues.push({ path: "highlights", message: "highlights needs at least one non-empty list (or omit the field)", severity: "error" });
    return issues;
  }
  const heard = new Set(
    content.lyrics.filter((line) => !foreignLines.has(line.id)).flatMap((line) => line.tokens.map((token) => token.lexemeId).filter((id) => !!id))
  );
  for (const kind of HIGHLIGHT_KINDS) {
    const list = highlights[kind];
    if (!Array.isArray(list)) continue;
    const known = new Set(itemIds(content, kind));
    const seen = /* @__PURE__ */ new Set();
    const field = HIGHLIGHT_REF[kind];
    list.forEach((entry, index) => {
      const at = `highlights.${kind}[${index}]`;
      const ref = entry && typeof entry === "object" ? highlightRef(kind, entry) : "";
      if (!ref) return;
      if (!known.has(ref)) {
        const where = kind === "vocabulary" ? "vocabulary card" : kind === "grammar" ? "grammar card" : kind === "idioms" ? "idiom" : "sentence";
        issues.push({ path: `${at}.${field}`, message: `no ${where} "${ref}" in this song`, severity: "error" });
      }
      if (seen.has(ref)) issues.push({ path: `${at}.${field}`, message: `"${ref}" is highlighted twice`, severity: "error" });
      seen.add(ref);
      if (!!entry.reasonFa?.trim() !== !!entry.reasonEn?.trim()) {
        issues.push({ path: at, message: "write the reason in both Persian and English (reasonFa + reasonEn)", severity: "warning" });
      }
      if (kind === "vocabulary" && known.has(ref) && !heard.has(ref)) {
        issues.push({ path: `${at}.${field}`, message: `"${ref}" is not linked from any lyric token, so it cannot be marked in the lyrics`, severity: "warning" });
      }
    });
    const total = known.size;
    const share = kind === "vocabulary" ? 0.4 : 0.5;
    const roomy = Math.max(kind === "vocabulary" ? 3 : 1, Math.ceil(total * share));
    if ((kind === "vocabulary" || kind === "grammar") && list.length > roomy) {
      issues.push({
        path: `highlights.${kind}`,
        message: `${list.length} of ${total} ${kind === "vocabulary" ? "words" : "grammar cards"} are highlighted; keep only the most useful (at most ${roomy})`,
        severity: "warning"
      });
    }
  }
  return issues;
}
function validateTable(table, prefix, issues) {
  if (!table) {
    issues.push({ path: prefix, message: "table is missing", severity: "error" });
    return;
  }
  const columns = Array.isArray(table.columns) ? table.columns : [];
  const rows = Array.isArray(table.rows) ? table.rows : [];
  if (columns.length < 1) issues.push({ path: `${prefix}.columns`, message: "a table needs at least one header cell", severity: "error" });
  if (rows.length < 1) issues.push({ path: `${prefix}.rows`, message: "a table needs at least one data row", severity: "error" });
  if (columns.length > 8) issues.push({ path: `${prefix}.columns`, message: "at most 8 columns are allowed", severity: "error" });
  rows.forEach((row, rowIndex) => {
    if (!Array.isArray(row) || row.length !== columns.length) {
      issues.push({
        path: `${prefix}.rows[${rowIndex}]`,
        message: `row has ${Array.isArray(row) ? row.length : 0} cells but the header has ${columns.length}`,
        severity: "error"
      });
      return;
    }
    row.forEach((cell, cellIndex) => {
      if (isCellObject(cell)) {
        if (typeof cell.fa !== "string" || typeof cell.en !== "string") {
          issues.push({ path: `${prefix}.rows[${rowIndex}][${cellIndex}]`, message: "bilingual cells need both fa and en", severity: "error" });
        }
      } else if (typeof cell !== "string") {
        issues.push({ path: `${prefix}.rows[${rowIndex}][${cellIndex}]`, message: "cell must be text or {fa,en}", severity: "error" });
      }
    });
  });
  if (!table.titleFa || !table.titleEn) {
    issues.push({ path: `${prefix}`, message: "table titleFa/titleEn are required", severity: "error" });
  }
}
function uniqueIds(items) {
  return new Set(items.map((item) => item.id)).size === items.length;
}
function isPermutation(order, ids) {
  if (!order) return true;
  if (order.length !== ids.length || new Set(order).size !== order.length) return false;
  const set = new Set(ids);
  return order.every((id) => set.has(id));
}
function validateQuestion(question, prefix, lineIds, lexemeIds) {
  const issues = [];
  if (!ID_RE.test(question.id)) {
    issues.push({ path: `${prefix}.id`, message: "question id is not a valid slug", severity: "error" });
  }
  if (question.lineId && !lineIds.has(question.lineId)) {
    issues.push({ path: `${prefix}.lineId`, message: `unknown line "${question.lineId}"`, severity: "error" });
  }
  (question.relatedLexemeIds ?? []).forEach((lexemeId, index) => {
    if (!lexemeIds.has(lexemeId)) {
      issues.push({ path: `${prefix}.relatedLexemeIds[${index}]`, message: `unknown lexeme "${lexemeId}"`, severity: "error" });
    }
  });
  if (!question.explanationFa?.trim() || !question.explanationEn?.trim()) {
    issues.push({ path: prefix, message: "each question needs fa and en explanations", severity: "error" });
  }
  if (question.type === "choice") {
    if (question.options.length < 2) {
      issues.push({ path: `${prefix}.options`, message: "choice questions need at least two options", severity: "error" });
    }
    if (!uniqueIds(question.options)) {
      issues.push({ path: `${prefix}.options`, message: "option ids must be unique", severity: "error" });
    }
    if (!question.options.some((option) => option.id === question.correctId)) {
      issues.push({ path: `${prefix}.correctId`, message: `correctId "${question.correctId}" is not one of the options`, severity: "error" });
    }
  } else if (question.type === "match") {
    if (question.pairs.length < 2) {
      issues.push({ path: `${prefix}.pairs`, message: "match questions need at least two pairs", severity: "error" });
    }
    if (!uniqueIds(question.pairs)) {
      issues.push({ path: `${prefix}.pairs`, message: "pair ids must be unique", severity: "error" });
    }
    question.pairs.forEach((pair, index) => {
      if (!lexemeIds.has(pair.lexemeId)) {
        issues.push({ path: `${prefix}.pairs[${index}].lexemeId`, message: `unknown lexeme "${pair.lexemeId}"`, severity: "error" });
      }
    });
    if (question.meaningOrder && !isPermutation(question.meaningOrder, question.pairs.map((pair) => pair.id))) {
      issues.push({ path: `${prefix}.meaningOrder`, message: "meaningOrder must be a permutation of the pair ids", severity: "error" });
    }
  } else if (question.type === "order") {
    if (question.chunks.length < 2) {
      issues.push({ path: `${prefix}.chunks`, message: "order questions need at least two chunks", severity: "error" });
    }
    if (!uniqueIds(question.chunks)) {
      issues.push({ path: `${prefix}.chunks`, message: "chunk ids must be unique", severity: "error" });
    }
    if (question.presentationOrder && !isPermutation(question.presentationOrder, question.chunks.map((chunk) => chunk.id))) {
      issues.push({ path: `${prefix}.presentationOrder`, message: "presentationOrder must be a permutation of the chunk ids", severity: "error" });
    }
  } else if (question.type === "typing") {
    if (!question.context?.trim()) {
      issues.push({ path: `${prefix}.context`, message: "typing questions need a sentence with a gap", severity: "error" });
    }
    const normalized = question.accepted.map(normalizeAnswer);
    if (new Set(normalized).size !== normalized.length) {
      issues.push({ path: `${prefix}.accepted`, message: "accepted answers duplicate each other after normalization", severity: "error" });
    }
    if (normalized.some((answer) => answer.length === 0)) {
      issues.push({ path: `${prefix}.accepted`, message: "accepted answers cannot be empty", severity: "error" });
    }
  }
  return issues;
}
function contentErrorMessage(issue) {
  return `${issue.path}: ${issue.message}`;
}
function formatIssues(issues) {
  return issues.map(contentErrorMessage).join("; ");
}
var FORBIDDEN_KEYS = /* @__PURE__ */ new Set([
  "media",
  "startMs",
  "endMs",
  "audio",
  "audioPath",
  "audioBase64",
  "coverPath",
  "base64",
  "dataUrl",
  "encryptionKey",
  "signature"
]);
function findForbiddenKeys(value, prefix = "$") {
  const issues = [];
  const walk = (node, location) => {
    if (Array.isArray(node)) {
      node.forEach((child, index) => walk(child, `${location}[${index}]`));
      return;
    }
    if (!node || typeof node !== "object") {
      if (typeof node === "string" && /^data:(?:audio|image)\//i.test(node.trim())) {
        issues.push({ path: location, message: "embedded media data URLs are not allowed in a raw draft", severity: "error" });
      }
      return;
    }
    for (const [key, child] of Object.entries(node)) {
      if (FORBIDDEN_KEYS.has(key)) {
        issues.push({
          path: `${location}.${key}`,
          message: `"${key}" is not allowed in a content-only draft (Windows selects media and owns timing)`,
          severity: "error"
        });
      }
      walk(child, `${location}.${key}`);
    }
  };
  walk(value, prefix);
  return issues;
}
function validateLessonSemantics(lesson, mediaDurationMs, audioSha256) {
  const issues = validateContentSemantics(lesson);
  const seen = /* @__PURE__ */ new Set();
  lesson.lyrics.forEach((line, index) => {
    if (!Number.isInteger(line.startMs) || line.startMs < 0) {
      issues.push({ path: `lyrics[${index}].startMs`, message: "startMs must be a non-negative integer", severity: "error" });
      return;
    }
    if (line.startMs >= mediaDurationMs) {
      issues.push({
        path: `lyrics[${index}].startMs`,
        message: `startMs ${line.startMs} is outside the ${mediaDurationMs} ms audio`,
        severity: "error"
      });
    }
    if (seen.has(line.startMs)) {
      issues.push({ path: `lyrics[${index}].startMs`, message: `startMs ${line.startMs} is used by another line`, severity: "error" });
    }
    seen.add(line.startMs);
    if (index > 0 && line.startMs <= lesson.lyrics[index - 1].startMs) {
      issues.push({ path: `lyrics[${index}].startMs`, message: "lyric starts must increase strictly", severity: "error" });
    }
    if (line.endMs !== void 0) {
      if (line.endMs <= line.startMs) {
        issues.push({ path: `lyrics[${index}].endMs`, message: "endMs must be after startMs", severity: "error" });
      } else if (line.endMs > mediaDurationMs) {
        issues.push({ path: `lyrics[${index}].endMs`, message: "endMs is after the end of the audio", severity: "error" });
      } else {
        const next = lesson.lyrics[index + 1];
        if (next && line.endMs > next.startMs) {
          issues.push({ path: `lyrics[${index}].endMs`, message: "endMs overlaps the next line", severity: "warning" });
        }
      }
    }
  });
  if (lesson.media.audio.sha256 !== audioSha256) {
    issues.push({ path: "media.audio.sha256", message: "media hash does not match the local audio copy", severity: "error" });
  }
  if (Math.abs(lesson.media.audio.durationMs - mediaDurationMs) > 1e3) {
    issues.push({ path: "media.audio.durationMs", message: "declared duration differs from the audio by more than 1 s", severity: "error" });
  }
  if (!lesson.artist?.trim()) issues.push({ path: "artist", message: "artist is required for export", severity: "error" });
  if (!lesson.credits?.audio?.trim()) issues.push({ path: "credits.audio", message: "audio credit is required", severity: "error" });
  if (!lesson.credits?.lyrics?.trim()) issues.push({ path: "credits.lyrics", message: "lyrics credit is required", severity: "error" });
  if (lesson.media.cover && !lesson.credits?.cover?.trim()) {
    issues.push({ path: "credits.cover", message: "a cover is included but credits.cover is empty", severity: "error" });
  }
  if (lesson.media.storyAudio) {
    const story = lesson.media.storyAudio;
    if (!Number.isInteger(story.durationMs) || story.durationMs < 1 || story.durationMs > 864e5) {
      issues.push({ path: "media.storyAudio.durationMs", message: "story audio duration must be between 1 ms and 24 h", severity: "error" });
    }
    if (!/^story\.(mp3|m4a|wav)$/.test(story.path)) {
      issues.push({ path: "media.storyAudio.path", message: "story audio path must be story.mp3, story.m4a or story.wav", severity: "error" });
    }
  }
  issues.push(...validateStoryTiming(lesson));
  return issues;
}
function validateStoryTiming(lesson) {
  const issues = [];
  const pages = lesson.story?.pages ?? [];
  const lines = [];
  pages.forEach((page, pageIndex) => {
    if (typeof page === "string") {
      if (lesson.media.storyAudio) {
        issues.push({ path: `story.pages[${pageIndex}]`, message: "a story with story audio must use line pages so every line can be timed", severity: "error" });
      }
      return;
    }
    (page.lines ?? []).forEach((line, lineIndex) => {
      lines.push({ path: `story.pages[${pageIndex}].lines[${lineIndex}]`, startMs: line.startMs, endMs: line.endMs });
    });
  });
  const audio = lesson.media.storyAudio;
  if (!audio) {
    const timed = lines.find((line) => line.startMs !== void 0 || line.endMs !== void 0);
    if (timed) issues.push({ path: `${timed.path}.startMs`, message: "story line timing needs media.storyAudio", severity: "error" });
    return issues;
  }
  let previousStart = -1;
  lines.forEach((line, index) => {
    if (line.startMs === void 0 || line.endMs === void 0) {
      issues.push({ path: line.path, message: "with media.storyAudio every story line needs startMs and endMs", severity: "error" });
      return;
    }
    if (!Number.isInteger(line.startMs) || !Number.isInteger(line.endMs)) {
      issues.push({ path: line.path, message: "story timing must be integer milliseconds", severity: "error" });
      return;
    }
    if (line.startMs <= previousStart) {
      issues.push({ path: `${line.path}.startMs`, message: "story line starts must strictly increase in reading order", severity: "error" });
    }
    previousStart = line.startMs;
    if (line.startMs >= audio.durationMs) {
      issues.push({ path: `${line.path}.startMs`, message: `startMs ${line.startMs} is outside the ${audio.durationMs} ms story audio`, severity: "error" });
    }
    if (line.endMs <= line.startMs) {
      issues.push({ path: `${line.path}.endMs`, message: "endMs must be after startMs", severity: "error" });
    }
    if (line.endMs > audio.durationMs) {
      issues.push({ path: `${line.path}.endMs`, message: `endMs ${line.endMs} is past the ${audio.durationMs} ms story audio`, severity: "error" });
    }
    const next = lines[index + 1];
    if (next?.startMs !== void 0 && line.endMs > next.startMs) {
      issues.push({ path: `${line.path}.endMs`, message: "endMs overlaps the next story line", severity: "error" });
    }
  });
  return issues;
}
function parseStrictJson(text) {
  let index = 0;
  const length = text.length;
  const pathStack = [];
  const fail = (message) => {
    throw new Error(`${message} at offset ${index}${pathStack.length ? ` (${pathStack.join("")})` : ""}`);
  };
  const skipWhitespace = () => {
    while (index < length) {
      const char = text[index];
      if (char === " " || char === "	" || char === "\n" || char === "\r") index += 1;
      else break;
    }
  };
  const parseString = () => {
    const start = index;
    index += 1;
    while (index < length) {
      const char = text[index];
      if (char === "\\") {
        index += 2;
        continue;
      }
      if (char === '"') {
        index += 1;
        try {
          return JSON.parse(text.slice(start, index));
        } catch {
          return fail("invalid string escape");
        }
      }
      if (char === "\n" || char === "\r") return fail("newline inside string");
      index += 1;
    }
    return fail("unterminated string");
  };
  const parseNumber = () => {
    const match = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(text.slice(index));
    if (!match) return fail("invalid number");
    index += match[0].length;
    const value2 = Number(match[0]);
    if (!Number.isFinite(value2)) return fail("number is not finite");
    return value2;
  };
  const parseValue = () => {
    skipWhitespace();
    const char = text[index];
    if (char === "{") {
      index += 1;
      const object = {};
      const keys = /* @__PURE__ */ new Set();
      skipWhitespace();
      if (text[index] === "}") {
        index += 1;
        return object;
      }
      for (; ; ) {
        skipWhitespace();
        if (text[index] !== '"') return fail("object key must be a string");
        const key = parseString();
        if (keys.has(key)) return fail(`duplicate object key "${key}"`);
        keys.add(key);
        skipWhitespace();
        if (text[index] !== ":") return fail("expected ':' after object key");
        index += 1;
        pathStack.push(`.${key}`);
        object[key] = parseValue();
        pathStack.pop();
        skipWhitespace();
        if (text[index] === ",") {
          index += 1;
          continue;
        }
        if (text[index] === "}") {
          index += 1;
          return object;
        }
        return fail("expected ',' or '}'");
      }
    }
    if (char === "[") {
      index += 1;
      const array = [];
      skipWhitespace();
      if (text[index] === "]") {
        index += 1;
        return array;
      }
      for (; ; ) {
        pathStack.push(`[${array.length}]`);
        array.push(parseValue());
        pathStack.pop();
        skipWhitespace();
        if (text[index] === ",") {
          index += 1;
          continue;
        }
        if (text[index] === "]") {
          index += 1;
          return array;
        }
        return fail("expected ',' or ']'");
      }
    }
    if (char === '"') return parseString();
    if (char === "-" || char >= "0" && char <= "9") return parseNumber();
    if (text.startsWith("true", index)) {
      index += 4;
      return true;
    }
    if (text.startsWith("false", index)) {
      index += 5;
      return false;
    }
    if (text.startsWith("null", index)) {
      index += 4;
      return null;
    }
    return fail("unexpected token");
  };
  if (text.charCodeAt(0) === 65279) fail("UTF-8 BOM is not allowed");
  const value = parseValue();
  skipWhitespace();
  if (index !== length) fail("trailing data after JSON value");
  return value;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  extendDraftOnlyFields,
  extendHighlights,
  findForbiddenKeys,
  formatIssues,
  normalizeAnswer,
  normalizeKey,
  parseStrictJson,
  validateContentSemantics,
  validateDraftStructure,
  validateLessonSemantics,
  validateLessonStructure,
  validateStoryTiming
});
