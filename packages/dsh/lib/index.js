import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname, extname, isAbsolute, join, resolve } from "node:path";
import { diffChars } from "diff";
import JSZip from "jszip";
import { DOMParser, XMLSerializer } from "@xmldom/xmldom";

//#region ../core/src/ooxml/templates.ts
const PAPER_DIMENSIONS_MM = {
	A4: {
		widthMm: 210,
		heightMm: 297
	},
	B5: {
		widthMm: 176,
		heightMm: 250
	},
	Letter: {
		widthMm: 215.9,
		heightMm: 279.4
	}
};
/**
* Built-in GB/T 9704-2012 (党政机关公文格式) template.
*/
const GBT9704_TEMPLATE = {
	id: "gbt9704",
	name: "党政公文 (GB/T 9704)",
	badge: "国标内置",
	description: "A4 版心（上37/下35/左28/右26mm、22行×28字），2号小标宋标题，3号仿宋正文固定行距28磅，四级公文标题序数与宋体四号双面奇偶页码。",
	builtin: true,
	category: "govdoc",
	page: {
		paperSize: "A4",
		marginTopMm: 37,
		marginBottomMm: 35,
		marginLeftMm: 28,
		marginRightMm: 26,
		toleranceMm: 1.2,
		enableDocGrid: true,
		gridLinesPerPage: 22,
		gridCharsPerLine: 28,
		pageNumberStyle: "gbt",
		pageNumberDuplex: true,
		pageNumberFont: "宋体",
		pageNumberSizePt: 14
	},
	body: {
		zhFont: "仿宋_GB2312",
		enFont: "Times New Roman",
		fontSizePt: 16,
		lineRule: "exact",
		lineValue: 28,
		firstLineChars: 2,
		align: "both",
		spaceBeforePt: 0,
		spaceAfterPt: 0
	},
	salutation: {
		enabled: true,
		zhFont: "仿宋_GB2312",
		fontSizePt: 16,
		requireFullWidthColon: true,
		firstLineChars: 0
	},
	headings: [
		{
			level: 0,
			label: "公文主标题",
			numberingHint: "无序号",
			pattern: "",
			zhFont: "方正小标宋简体",
			enFont: "Times New Roman",
			fontSizePt: 22,
			bold: false,
			align: "center",
			firstLineChars: 0,
			spaceBeforePt: 0,
			spaceAfterPt: 0,
			forbidTrailingPunctuation: true
		},
		{
			level: 1,
			label: "一级标题",
			numberingHint: "一、二、",
			pattern: "^[一二三四五六七八九十百千]+、",
			zhFont: "黑体",
			enFont: "Times New Roman",
			fontSizePt: 16,
			bold: false,
			align: "both",
			firstLineChars: 2,
			forbidTrailingPunctuation: true
		},
		{
			level: 2,
			label: "二级标题",
			numberingHint: "（一）（二）",
			pattern: "^（[一二三四五六七八九十百千]+）",
			zhFont: "楷体_GB2312",
			enFont: "Times New Roman",
			fontSizePt: 16,
			bold: false,
			align: "both",
			firstLineChars: 2,
			forbidTrailingPunctuation: false
		},
		{
			level: 3,
			label: "三级标题",
			numberingHint: "1. 2.",
			pattern: "^\\d+\\.(?!\\d)",
			zhFont: "仿宋_GB2312",
			enFont: "Times New Roman",
			fontSizePt: 16,
			bold: false,
			align: "both",
			firstLineChars: 2,
			forbidTrailingPunctuation: false
		},
		{
			level: 4,
			label: "四级标题",
			numberingHint: "（1）（2）",
			pattern: "^（\\d+）",
			zhFont: "仿宋_GB2312",
			enFont: "Times New Roman",
			fontSizePt: 16,
			bold: false,
			align: "both",
			firstLineChars: 2,
			forbidTrailingPunctuation: false
		}
	],
	rules: {
		fixFullWidthPunctuation: true,
		cleanManualIndentSpaces: true,
		removeExcessBlankParagraphs: true,
		normalizeArabicDate: true,
		checkRedLineHeader: false,
		autoInsertPageNumbers: true
	},
	output: {
		defaultMode: "track-changes",
		addFormatComments: true,
		authorName: "DSH公文助手"
	}
};
/**
* Built-in Academic Thesis / Paper template.
*/
const ACADEMIC_TEMPLATE = {
	id: "academic",
	name: "学术论文 / 学位论文",
	badge: "高校通用",
	description: "A4 页面（上下25.4/左右31.7mm），小四宋体正文、Times New Roman 西文，固定行距20磅，黑体多级数字标题（1 / 1.1 / 1.1.1）。",
	builtin: true,
	category: "academic",
	page: {
		paperSize: "A4",
		marginTopMm: 25.4,
		marginBottomMm: 25.4,
		marginLeftMm: 31.7,
		marginRightMm: 31.7,
		toleranceMm: 1.5,
		enableDocGrid: false,
		gridLinesPerPage: 38,
		gridCharsPerLine: 38,
		pageNumberStyle: "center",
		pageNumberDuplex: false,
		pageNumberFont: "宋体",
		pageNumberSizePt: 10.5
	},
	body: {
		zhFont: "宋体",
		enFont: "Times New Roman",
		fontSizePt: 12,
		lineRule: "exact",
		lineValue: 20,
		firstLineChars: 2,
		align: "both",
		spaceBeforePt: 0,
		spaceAfterPt: 0
	},
	salutation: {
		enabled: false,
		zhFont: "宋体",
		fontSizePt: 12,
		requireFullWidthColon: false,
		firstLineChars: 0
	},
	headings: [
		{
			level: 0,
			label: "论文题目",
			numberingHint: "无序号",
			pattern: "",
			zhFont: "黑体",
			enFont: "Times New Roman",
			fontSizePt: 22,
			bold: true,
			align: "center",
			firstLineChars: 0,
			spaceBeforePt: 12,
			spaceAfterPt: 12,
			forbidTrailingPunctuation: true
		},
		{
			level: 1,
			label: "一级标题",
			numberingHint: "1 / 第一章",
			pattern: "^(第[一二三四五六七八九十]+章|\\d+\\s+[^\\d.])",
			zhFont: "黑体",
			enFont: "Times New Roman",
			fontSizePt: 16,
			bold: true,
			align: "left",
			firstLineChars: 0,
			spaceBeforePt: 12,
			spaceAfterPt: 6,
			forbidTrailingPunctuation: true
		},
		{
			level: 2,
			label: "二级标题",
			numberingHint: "1.1",
			pattern: "^\\d+\\.\\d+(?!\\.\\d)\\s*",
			zhFont: "黑体",
			enFont: "Times New Roman",
			fontSizePt: 14,
			bold: true,
			align: "left",
			firstLineChars: 0,
			spaceBeforePt: 6,
			spaceAfterPt: 6,
			forbidTrailingPunctuation: true
		},
		{
			level: 3,
			label: "三级标题",
			numberingHint: "1.1.1",
			pattern: "^\\d+\\.\\d+\\.\\d+\\s*",
			zhFont: "黑体",
			enFont: "Times New Roman",
			fontSizePt: 12,
			bold: true,
			align: "left",
			firstLineChars: 0,
			spaceBeforePt: 4,
			spaceAfterPt: 4,
			forbidTrailingPunctuation: true
		}
	],
	rules: {
		fixFullWidthPunctuation: true,
		cleanManualIndentSpaces: true,
		removeExcessBlankParagraphs: true,
		normalizeArabicDate: false,
		checkRedLineHeader: false,
		autoInsertPageNumbers: true
	},
	output: {
		defaultMode: "track-changes",
		addFormatComments: true,
		authorName: "DSH论文助手"
	}
};
/**
* Built-in Business Report / Proposal template.
*/
const BUSINESS_TEMPLATE = {
	id: "business",
	name: "企业报告 / 标书",
	badge: "商务预设",
	description: "A4 25mm 均衡边距，微软雅黑标题体系 + 五号/小四清晰正文，1.5倍舒适行距，段后适度留白。",
	builtin: true,
	category: "business",
	page: {
		paperSize: "A4",
		marginTopMm: 25,
		marginBottomMm: 25,
		marginLeftMm: 25,
		marginRightMm: 25,
		toleranceMm: 1.5,
		enableDocGrid: false,
		gridLinesPerPage: 36,
		gridCharsPerLine: 40,
		pageNumberStyle: "center",
		pageNumberDuplex: false,
		pageNumberFont: "宋体",
		pageNumberSizePt: 10.5
	},
	body: {
		zhFont: "微软雅黑",
		enFont: "Calibri",
		fontSizePt: 10.5,
		lineRule: "multiple",
		lineValue: 1.5,
		firstLineChars: 0,
		align: "left",
		spaceBeforePt: 0,
		spaceAfterPt: 6
	},
	salutation: {
		enabled: false,
		zhFont: "微软雅黑",
		fontSizePt: 10.5,
		requireFullWidthColon: false,
		firstLineChars: 0
	},
	headings: [
		{
			level: 0,
			label: "报告主标题",
			numberingHint: "无序号",
			pattern: "",
			zhFont: "微软雅黑",
			enFont: "Calibri",
			fontSizePt: 22,
			bold: true,
			align: "center",
			firstLineChars: 0,
			spaceBeforePt: 0,
			spaceAfterPt: 14,
			forbidTrailingPunctuation: true
		},
		{
			level: 1,
			label: "一级标题",
			numberingHint: "一、 / 1.",
			pattern: "^([一二三四五六七八九十]+、|\\d+\\.\\s+)",
			zhFont: "微软雅黑",
			enFont: "Calibri",
			fontSizePt: 14,
			bold: true,
			align: "left",
			firstLineChars: 0,
			spaceBeforePt: 12,
			spaceAfterPt: 6,
			forbidTrailingPunctuation: true
		},
		{
			level: 2,
			label: "二级标题",
			numberingHint: "（一） / 1.1",
			pattern: "^(（[一二三四五六七八九十]+）|\\d+\\.\\d+)",
			zhFont: "微软雅黑",
			enFont: "Calibri",
			fontSizePt: 12,
			bold: true,
			align: "left",
			firstLineChars: 0,
			spaceBeforePt: 8,
			spaceAfterPt: 4,
			forbidTrailingPunctuation: true
		},
		{
			level: 3,
			label: "三级标题",
			numberingHint: "1） / （1）",
			pattern: "^(（\\d+）|\\d+）)",
			zhFont: "微软雅黑",
			enFont: "Calibri",
			fontSizePt: 10.5,
			bold: true,
			align: "left",
			firstLineChars: 0,
			spaceBeforePt: 4,
			spaceAfterPt: 2,
			forbidTrailingPunctuation: false
		}
	],
	rules: {
		fixFullWidthPunctuation: true,
		cleanManualIndentSpaces: true,
		removeExcessBlankParagraphs: true,
		normalizeArabicDate: false,
		checkRedLineHeader: false,
		autoInsertPageNumbers: true
	},
	output: {
		defaultMode: "track-changes",
		addFormatComments: true,
		authorName: "DSH文档助手"
	}
};
const BUILTIN_TEMPLATES = [
	GBT9704_TEMPLATE,
	ACADEMIC_TEMPLATE,
	BUSINESS_TEMPLATE
];
function cloneTemplate(template) {
	return JSON.parse(JSON.stringify(template));
}
function findBuiltinTemplate(id) {
	if (!id) return cloneTemplate(GBT9704_TEMPLATE);
	return cloneTemplate(BUILTIN_TEMPLATES.find((t) => t.id === id) ?? GBT9704_TEMPLATE);
}
/** Font equivalence groups (GB2312 / FangSong / KaiTi / SimHei / FZXBSJ variants on Windows/macOS). */
const FONT_ALIASES = {
	"仿宋_gb2312": [
		"仿宋_gb2312",
		"仿宋",
		"fangsong",
		"fangsong_gb2312",
		"stfangsong",
		"华文仿宋"
	],
	"楷体_gb2312": [
		"楷体_gb2312",
		"楷体",
		"kaiti",
		"kaiti_gb2312",
		"stkaiti",
		"华文楷体"
	],
	"方正小标宋简体": [
		"方正小标宋简体",
		"fzxbsjw--gb1-0",
		"方正小标宋_gbk",
		"小标宋体",
		"fzxbsk--gbk1-0"
	],
	"黑体": [
		"黑体",
		"simhei",
		"heiti sc",
		"stheiti",
		"思源黑体"
	],
	"宋体": [
		"宋体",
		"simsun",
		"nsimsun",
		"songti sc",
		"stsong"
	],
	"微软雅黑": [
		"微软雅黑",
		"microsoft yahei",
		"microsoft yahei ui"
	],
	"times new roman": ["times new roman", "times"]
};
function fontsMatch(actual, expected) {
	if (!actual) return false;
	const normActual = actual.trim().toLowerCase();
	const normExpected = expected.trim().toLowerCase();
	if (normActual === normExpected) return true;
	for (const group of Object.values(FONT_ALIASES)) if (group.includes(normExpected) && group.includes(normActual)) return true;
	return false;
}

//#endregion
//#region ../core/src/inspect/snapshot-inspector.ts
const CHINESE_DATE_RE = /^[〇零一二三四五六七八九十]{2,4}年[一二三四五六七八九十]{1,3}月[一二三四五六七八九十]{1,3}日$/;
const ARABIC_DATE_RE = /^\d{4}年\d{1,2}月\d{1,2}日$/;
const ATTACHMENT_RE = /^附件[：:]/;
const HALF_WIDTH_CJK_PUNCT_RE = /[\u4e00-\u9fff][,;:!?()]|[,;:!?()][\u4e00-\u9fff]/;
const MANUAL_INDENT_RE = /^[\u0020\u3000\t]{2,}/;
const BAD_LEVEL2_RE = /^\([一二三四五六七八九十百千]+\)/;
const BAD_LEVEL3_RE = /^\d+、/;
const BAD_LEVEL4_RE = /^\(\d+\)/;
function getHeadingRule(template, level) {
	return template.headings.find((h) => h.level === level);
}
function matchesHeadingPattern(text, rule) {
	if (!rule || !rule.pattern) return false;
	try {
		return new RegExp(rule.pattern).test(text);
	} catch {
		return false;
	}
}
function classifyParagraphs(rawTexts, template) {
	const roles = rawTexts.map(() => "body");
	let titleIdx = -1;
	for (let i = 0; i < rawTexts.length; i++) {
		const trimmed = (rawTexts[i] ?? "").trim();
		if (trimmed === "") {
			roles[i] = "blank";
			continue;
		}
		if (titleIdx === -1 && trimmed.length <= 80 && !trimmed.endsWith("：") && !trimmed.endsWith(":")) {
			roles[i] = "title";
			titleIdx = i;
			break;
		}
		break;
	}
	for (let i = 0; i < rawTexts.length; i++) {
		const trimmed = (rawTexts[i] ?? "").trim();
		if (trimmed === "") {
			roles[i] = "blank";
			continue;
		}
		if (i === titleIdx) continue;
		if (template.salutation.enabled && titleIdx >= 0 && i > titleIdx && i <= titleIdx + 3 && roles.slice(titleIdx + 1, i).every((r) => r === "blank") && trimmed.length <= 60 && (trimmed.endsWith("：") || trimmed.endsWith(":"))) {
			roles[i] = "salutation";
			continue;
		}
		if (ATTACHMENT_RE.test(trimmed)) {
			roles[i] = "attachment";
			continue;
		}
		if (CHINESE_DATE_RE.test(trimmed) || ARABIC_DATE_RE.test(trimmed)) {
			roles[i] = "date";
			continue;
		}
		const h1 = getHeadingRule(template, 1);
		const h2 = getHeadingRule(template, 2);
		const h3 = getHeadingRule(template, 3);
		const h4 = getHeadingRule(template, 4);
		if (matchesHeadingPattern(trimmed, h1)) {
			roles[i] = "heading1";
			continue;
		}
		if (matchesHeadingPattern(trimmed, h2) || template.category === "govdoc" && BAD_LEVEL2_RE.test(trimmed)) {
			roles[i] = "heading2";
			continue;
		}
		if (matchesHeadingPattern(trimmed, h3) || template.category === "govdoc" && BAD_LEVEL3_RE.test(trimmed)) {
			roles[i] = "heading3";
			continue;
		}
		if (matchesHeadingPattern(trimmed, h4) || template.category === "govdoc" && BAD_LEVEL4_RE.test(trimmed)) {
			roles[i] = "heading4";
			continue;
		}
		roles[i] = "body";
	}
	for (let i = 1; i < roles.length; i++) if (roles[i] === "date" && roles[i - 1] === "body") {
		const prev = (rawTexts[i - 1] ?? "").trim();
		if (prev.length > 0 && prev.length <= 36 && !/[。！？；]$/.test(prev)) roles[i - 1] = "signature";
	}
	return roles;
}
const CN_DIGITS = {
	"〇": "0",
	"零": "0",
	"一": "1",
	"二": "2",
	"三": "3",
	"四": "4",
	"五": "5",
	"六": "6",
	"七": "7",
	"八": "8",
	"九": "9"
};
function parseCnNumber(token) {
	if (token === "十") return 10;
	if (token.startsWith("十")) return 10 + Number(CN_DIGITS[token.slice(1)] ?? "0");
	if (token.endsWith("十")) return Number(CN_DIGITS[token.slice(0, -1)] ?? "0") * 10;
	if (token.includes("十")) {
		const [tens, ones] = token.split("十");
		return Number(CN_DIGITS[tens ?? ""] ?? "0") * 10 + Number(CN_DIGITS[ones ?? ""] ?? "0");
	}
	return Number([...token].map((ch) => CN_DIGITS[ch] ?? ch).join(""));
}
function convertChineseDateToArabic(text) {
	const m = /^([〇零一二三四五六七八九]{4})年([一二三四五六七八九十]{1,3})月([一二三四五六七八九十]{1,3})日$/.exec(text.trim());
	if (!m) return text;
	const year = [...m[1]].map((ch) => CN_DIGITS[ch] ?? ch).join("");
	const month = parseCnNumber(m[2]);
	const day = parseCnNumber(m[3]);
	if (!Number.isFinite(month) || !Number.isFinite(day)) return text;
	return `${year}年${month}月${day}日`;
}
function fixCjkPunctuation(text) {
	return text.replace(/\(([\u4e00-\u9fff\d]+)\)/g, "（$1）").replace(/([\u4e00-\u9fff）》」”]),/g, "$1，").replace(/,([\u4e00-\u9fff（《「“])/g, "，$1").replace(/([\u4e00-\u9fff）》」”]);/g, "$1；").replace(/;([\u4e00-\u9fff（《「“])/g, "；$1").replace(/([\u4e00-\u9fff）》」”]):/g, "$1：").replace(/([\u4e00-\u9fff）》」”])!/g, "$1！").replace(/([\u4e00-\u9fff）》」”])\?/g, "$1？");
}
/**
* Pure in-memory document inspector shared by OOXML (.docx) and live WPS document snapshots.
*/
function inspectDocumentSnapshot(snapshot, template) {
	const { page, filePath } = snapshot;
	const comments = snapshot.comments ?? [];
	const roles = classifyParagraphs(snapshot.paragraphs.map((p) => p.text), template);
	const paragraphs = snapshot.paragraphs.map((p, idx) => ({
		...p,
		index: idx,
		role: roles[idx] ?? p.role ?? "body"
	}));
	const diagnostics = [];
	let diagSeq = 1;
	const addDiag = (item) => {
		diagnostics.push({
			id: `diag-${diagSeq++}`,
			...item
		});
	};
	const expectedPaper = PAPER_DIMENSIONS_MM[template.page.paperSize];
	const tol = template.page.toleranceMm;
	if (page.widthMm === void 0 || page.heightMm === void 0 || Math.abs(page.widthMm - expectedPaper.widthMm) > 2 || Math.abs(page.heightMm - expectedPaper.heightMm) > 2) addDiag({
		category: "page",
		severity: "error",
		ruleCode: "PAGE_SIZE",
		title: `纸张规格非 ${template.page.paperSize}`,
		message: `当前页面尺寸为 ${page.widthMm ?? "未设置"}×${page.heightMm ?? "未设置"}mm，规范要求 ${template.page.paperSize}（${expectedPaper.widthMm}×${expectedPaper.heightMm}mm）。`,
		suggestion: `将页面尺寸统一修正为 ${template.page.paperSize}。`,
		autoFixable: true
	});
	const badMargins = [
		[
			"上边距",
			page.marginTopMm,
			template.page.marginTopMm
		],
		[
			"下边距",
			page.marginBottomMm,
			template.page.marginBottomMm
		],
		[
			"左边距",
			page.marginLeftMm,
			template.page.marginLeftMm
		],
		[
			"右边距",
			page.marginRightMm,
			template.page.marginRightMm
		]
	].filter(([, actual, exp]) => actual === void 0 || Math.abs(actual - exp) > tol);
	if (badMargins.length > 0) addDiag({
		category: "page",
		severity: "error",
		ruleCode: "PAGE_MARGINS",
		title: "页边距不符合模板版心规范",
		message: badMargins.map(([label, actual, exp]) => `${label} ${actual ?? "未设置"}mm（应为 ${exp}mm）`).join("；"),
		suggestion: `统一设置页边距为上 ${template.page.marginTopMm} / 下 ${template.page.marginBottomMm} / 左 ${template.page.marginLeftMm} / 右 ${template.page.marginRightMm} mm。`,
		autoFixable: true
	});
	if (template.page.pageNumberStyle !== "none") {
		const isGbt = template.page.pageNumberStyle === "gbt";
		const expectedDuplex = template.page.pageNumberDuplex ?? isGbt;
		const expectedFont = template.page.pageNumberFont ?? (isGbt ? "宋体" : void 0);
		const expectedSize = template.page.pageNumberSizePt ?? (isGbt ? 14 : void 0);
		if (!page.hasFooterPageNumber) addDiag({
			category: "page-number",
			severity: "warning",
			ruleCode: "PAGE_NUMBER_MISSING",
			title: "缺少规范页脚页码",
			message: isGbt ? `未检测到页脚页码（规范要求 ${expectedFont ?? "宋体"} ${expectedSize ?? 14}pt 四号字，${expectedDuplex ? "双面打印奇右偶左空一字，" : ""}左右加一字线 — 1 —）。` : "未检测到文档页脚页码。",
			suggestion: "一键排版自动生成规范页脚页码域。",
			autoFixable: true
		});
		else {
			if (page.pageNumberDuplicate) addDiag({
				category: "page-number",
				severity: "error",
				ruleCode: "PAGE_NUMBER_DUPLICATE",
				title: "页脚存在重复页码",
				message: `检测到页脚包含多处页码对象（共 ${page.pageNumberCount ?? 2} 处），可能导致页码重叠或错位。`,
				suggestion: "一键排版会自动清理旧页码与浮动页码框，再重新写入唯一规范页码。",
				autoFixable: true
			});
			const badFont = Boolean(expectedFont && page.pageNumberFont && !fontsMatch(page.pageNumberFont, expectedFont));
			const badSize = Boolean(expectedSize !== void 0 && page.pageNumberSizePt !== void 0 && Math.abs(page.pageNumberSizePt - expectedSize) > .5);
			if (badFont || badSize) addDiag({
				category: "page-number",
				severity: "warning",
				ruleCode: "PAGE_NUMBER_FORMAT",
				title: "页码字体或字号不规范",
				message: `当前页码为「${page.pageNumberFont ?? "默认"} ${page.pageNumberSizePt ?? "默认"}pt」，规范要求「${expectedFont ?? "宋体"} ${expectedSize ?? 14}pt（四号）」。`,
				suggestion: `统一将页码字体设为${expectedFont ?? "宋体"}、字号设为 ${expectedSize ?? 14}pt。`,
				autoFixable: true
			});
			if (expectedDuplex && page.pageNumberDuplex === false) addDiag({
				category: "page-number",
				severity: "warning",
				ruleCode: "PAGE_NUMBER_DUPLEX",
				title: "页码未开启双面打印（奇偶页不同）",
				message: "公文规范要求双面打印版式：奇数页页码居右空一字，偶数页页码居左空一字。",
				suggestion: "一键排版将自动开启奇偶页不同并设置双面页码版式。",
				autoFixable: true
			});
		}
	}
	let consecutiveBlanks = 0;
	for (const para of paragraphs) {
		const trimmed = para.text.trim();
		const excerpt = trimmed.slice(0, 32);
		if (para.role === "blank") {
			consecutiveBlanks++;
			if (template.rules.removeExcessBlankParagraphs && consecutiveBlanks >= 2) addDiag({
				category: "spacing",
				severity: "info",
				ruleCode: "EXCESS_BLANK_LINE",
				title: "存在连续多余空行",
				message: `第 ${para.index + 1} 段为连续空段落。`,
				suggestion: "清理多余空段落以保持版面紧凑。",
				paragraphIndex: para.index,
				autoFixable: true
			});
			continue;
		}
		consecutiveBlanks = 0;
		if (template.rules.cleanManualIndentSpaces && MANUAL_INDENT_RE.test(para.text)) addDiag({
			category: "spacing",
			severity: "warning",
			ruleCode: "MANUAL_INDENT_SPACES",
			title: "使用手工空格代替首行缩进",
			message: `第 ${para.index + 1} 段开头含多余空格/制表符。`,
			suggestion: "清除段首手工空格，改为标准段落首行缩进属性。",
			paragraphIndex: para.index,
			excerpt,
			autoFixable: true
		});
		if (template.rules.fixFullWidthPunctuation && HALF_WIDTH_CJK_PUNCT_RE.test(trimmed)) addDiag({
			category: "punctuation",
			severity: "warning",
			ruleCode: "HALF_WIDTH_PUNCTUATION",
			title: "中文语境混用半角标点",
			message: `第 ${para.index + 1} 段包含紧邻中文的半角标点（如 , ; : ! ? ()）。`,
			suggestion: "自动转换为全角中文标点。",
			paragraphIndex: para.index,
			excerpt,
			autoFixable: true
		});
		if (para.role === "title") {
			const rule = getHeadingRule(template, 0);
			if (rule) {
				if (!fontsMatch(para.zhFont, rule.zhFont)) addDiag({
					category: "title",
					severity: "error",
					ruleCode: "TITLE_FONT",
					title: "主标题字体不规范",
					message: `当前字体为「${para.zhFont ?? "默认"}」，规范要求「${rule.zhFont}」。`,
					suggestion: `将主标题字体设为 ${rule.zhFont}。`,
					paragraphIndex: para.index,
					excerpt,
					autoFixable: true
				});
				if (para.fontSizePt === void 0 || Math.abs(para.fontSizePt - rule.fontSizePt) > .5) addDiag({
					category: "title",
					severity: "error",
					ruleCode: "TITLE_SIZE",
					title: "主标题字号不规范",
					message: `当前字号为 ${para.fontSizePt ?? "默认"}pt，规范要求 ${rule.fontSizePt}pt。`,
					suggestion: `将主标题字号调整为 ${rule.fontSizePt}pt。`,
					paragraphIndex: para.index,
					excerpt,
					autoFixable: true
				});
				if (para.align !== rule.align) addDiag({
					category: "title",
					severity: "error",
					ruleCode: "TITLE_ALIGN",
					title: "主标题对齐方式不规范",
					message: `当前对齐为「${para.align ?? "默认"}」，规范要求「${rule.align === "center" ? "居中" : rule.align}」。`,
					suggestion: "将主标题设为居中排列。",
					paragraphIndex: para.index,
					excerpt,
					autoFixable: true
				});
				if (rule.forbidTrailingPunctuation && /[。，、；：！？.,;:!?]$/.test(trimmed)) addDiag({
					category: "title",
					severity: "warning",
					ruleCode: "TITLE_TRAILING_PUNCT",
					title: "主标题末尾包含标点符号",
					message: "公文/文档主标题除书名号、引号外原则上不加末尾标点。",
					suggestion: "移除标题末尾多余标点。",
					paragraphIndex: para.index,
					excerpt,
					autoFixable: true
				});
			}
			continue;
		}
		if (para.role === "salutation" && template.salutation.enabled) {
			if (template.salutation.requireFullWidthColon && trimmed.endsWith(":")) addDiag({
				category: "salutation",
				severity: "warning",
				ruleCode: "SALUTATION_COLON",
				title: "主送机关末尾使用了半角冒号",
				message: "主送机关末尾应使用全角冒号「：」。",
				suggestion: "替换为全角冒号。",
				paragraphIndex: para.index,
				excerpt,
				autoFixable: true
			});
			if ((para.firstLineChars ?? 0) > .2 || (para.firstLinePt ?? 0) > 4) addDiag({
				category: "salutation",
				severity: "warning",
				ruleCode: "SALUTATION_INDENT",
				title: "主送机关未顶格书写",
				message: "规范要求主送机关编排于标题下空一行位置，居左顶格。",
				suggestion: "清除主送机关首行缩进。",
				paragraphIndex: para.index,
				excerpt,
				autoFixable: true
			});
			continue;
		}
		if (para.role === "heading1" || para.role === "heading2" || para.role === "heading3" || para.role === "heading4") {
			const level = Number(para.role.slice(7));
			const rule = getHeadingRule(template, level);
			if (template.category === "govdoc") {
				if (level === 2 && BAD_LEVEL2_RE.test(trimmed)) addDiag({
					category: "heading",
					severity: "error",
					ruleCode: "HEADING_L2_BRACKET",
					title: "二级标题使用了半角括号",
					message: `第 ${para.index + 1} 段二级标题应使用全角括号「（一）」。`,
					suggestion: "自动修正为全角中文括号。",
					paragraphIndex: para.index,
					excerpt,
					autoFixable: true
				});
				if (level === 3 && BAD_LEVEL3_RE.test(trimmed)) addDiag({
					category: "heading",
					severity: "error",
					ruleCode: "HEADING_L3_DOT",
					title: "三级标题序数误用顿号",
					message: `第 ${para.index + 1} 段三级标题应使用阿拉伯数字加下脚点「1.」，不能用「1、」。`,
					suggestion: "将「1、」自动修正为「1.」。",
					paragraphIndex: para.index,
					excerpt,
					autoFixable: true
				});
				if (level === 4 && BAD_LEVEL4_RE.test(trimmed)) addDiag({
					category: "heading",
					severity: "error",
					ruleCode: "HEADING_L4_BRACKET",
					title: "四级标题使用了半角括号",
					message: `第 ${para.index + 1} 段四级标题应使用全角括号「（1）」。`,
					suggestion: "自动修正为全角括号。",
					paragraphIndex: para.index,
					excerpt,
					autoFixable: true
				});
			}
			if (rule) {
				if (!fontsMatch(para.zhFont, rule.zhFont)) addDiag({
					category: "heading",
					severity: "error",
					ruleCode: `HEADING_L${level}_FONT`,
					title: `${rule.label}字体不规范`,
					message: `第 ${para.index + 1} 段字体为「${para.zhFont ?? "默认"}」，规范要求「${rule.zhFont}」。`,
					suggestion: `统一设为 ${rule.zhFont}。`,
					paragraphIndex: para.index,
					excerpt,
					autoFixable: true
				});
				if (para.fontSizePt === void 0 || Math.abs(para.fontSizePt - rule.fontSizePt) > .5) addDiag({
					category: "heading",
					severity: "error",
					ruleCode: `HEADING_L${level}_SIZE`,
					title: `${rule.label}字号不规范`,
					message: `第 ${para.index + 1} 段字号为 ${para.fontSizePt ?? "默认"}pt，规范要求 ${rule.fontSizePt}pt。`,
					suggestion: `调整字号为 ${rule.fontSizePt}pt。`,
					paragraphIndex: para.index,
					excerpt,
					autoFixable: true
				});
				if (rule.forbidTrailingPunctuation && /[。；，、.]$/.test(trimmed)) addDiag({
					category: "heading",
					severity: "warning",
					ruleCode: `HEADING_L${level}_PUNCT`,
					title: `${rule.label}句末误加标点`,
					message: `独立成行的${rule.label}末尾不应加句号或顿号。`,
					suggestion: "移除标题末尾标点。",
					paragraphIndex: para.index,
					excerpt,
					autoFixable: true
				});
			}
			continue;
		}
		if (para.role === "date") {
			if (template.rules.normalizeArabicDate && CHINESE_DATE_RE.test(trimmed)) addDiag({
				category: "date",
				severity: "error",
				ruleCode: "DATE_ARABIC_REQUIRED",
				title: "成文日期应使用阿拉伯数字",
				message: `GB/T 9704 规定成文日期用阿拉伯数字将年、月、日标全（如 2026年11月29日），当前为「${trimmed}」。`,
				suggestion: "自动转换为标准阿拉伯数字成文日期。",
				paragraphIndex: para.index,
				excerpt,
				autoFixable: true
			});
			continue;
		}
		if (para.role === "body") {
			if (!fontsMatch(para.zhFont, template.body.zhFont)) addDiag({
				category: "body",
				severity: "error",
				ruleCode: "BODY_FONT",
				title: "正文字体不规范",
				message: `第 ${para.index + 1} 段正文字体为「${para.zhFont ?? "默认"}」，规范要求「${template.body.zhFont}」。`,
				suggestion: `统一设为 ${template.body.zhFont}（西文/数字 ${template.body.enFont}）。`,
				paragraphIndex: para.index,
				excerpt,
				autoFixable: true
			});
			if (para.fontSizePt === void 0 || Math.abs(para.fontSizePt - template.body.fontSizePt) > .5) addDiag({
				category: "body",
				severity: "error",
				ruleCode: "BODY_SIZE",
				title: "正文字号不规范",
				message: `第 ${para.index + 1} 段字号为 ${para.fontSizePt ?? "默认"}pt，规范要求 ${template.body.fontSizePt}pt。`,
				suggestion: `统一调整为 ${template.body.fontSizePt}pt。`,
				paragraphIndex: para.index,
				excerpt,
				autoFixable: true
			});
			if (template.body.lineRule === "exact") {
				if (para.lineRule !== "exact" || para.linePt === void 0 || Math.abs(para.linePt - template.body.lineValue) > 1.5) addDiag({
					category: "body",
					severity: "warning",
					ruleCode: "BODY_LINE_SPACING",
					title: "正文行距不符合规范",
					message: `第 ${para.index + 1} 段行距非固定值 ${template.body.lineValue} 磅（当前：${para.linePt ? `${para.linePt}pt` : para.lineMultiple ? `${para.lineMultiple}倍` : "默认"}）。`,
					suggestion: `设为固定值 ${template.body.lineValue} 磅。`,
					paragraphIndex: para.index,
					excerpt,
					autoFixable: true
				});
			}
			if (template.body.firstLineChars > 0) {
				const expectedPt = template.body.firstLineChars * template.body.fontSizePt;
				const hasCharIndent = para.firstLineChars !== void 0 && Math.abs(para.firstLineChars - template.body.firstLineChars) <= .3;
				const hasPtIndent = para.firstLinePt !== void 0 && Math.abs(para.firstLinePt - expectedPt) <= 6;
				if (!hasCharIndent && !hasPtIndent) addDiag({
					category: "body",
					severity: "warning",
					ruleCode: "BODY_INDENT",
					title: "正文首行缩进不规范",
					message: `第 ${para.index + 1} 段未设置标准首行缩进 ${template.body.firstLineChars} 字符。`,
					suggestion: `设置首行缩进 ${template.body.firstLineChars} 字符。`,
					paragraphIndex: para.index,
					excerpt,
					autoFixable: true
				});
			}
		}
	}
	const errorCount = diagnostics.filter((d) => d.severity === "error").length;
	const warningCount = diagnostics.filter((d) => d.severity === "warning").length;
	const infoCount = diagnostics.filter((d) => d.severity === "info").length;
	const autoFixableCount = diagnostics.filter((d) => d.autoFixable).length;
	const penalty = Math.min(100, errorCount * 6 + warningCount * 2.5 + infoCount * 1);
	const score = Math.max(0, Math.round(100 - penalty));
	return {
		filePath,
		templateId: template.id,
		templateName: template.name,
		score,
		page,
		paragraphs,
		comments,
		diagnostics,
		summary: {
			totalParagraphs: paragraphs.filter((p) => p.role !== "blank").length,
			errorCount,
			warningCount,
			infoCount,
			autoFixableCount
		}
	};
}

//#endregion
//#region ../core/src/ooxml/docx-io.ts
const W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const R_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG_RELS_NS = "http://schemas.openxmlformats.org/package/2006/relationships";
const CONTENT_TYPES_NS = "http://schemas.openxmlformats.org/package/2006/content-types";
const XML_NS = "http://www.w3.org/XML/1998/namespace";
const COMMENTS_REL_TYPE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments";
const COMMENTS_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml";
const FOOTER_REL_TYPE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer";
const FOOTER_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml";
function mmToTwips(mm) {
	return Math.round(mm / 25.4 * 1440);
}
function twipsToMm(twips) {
	return Math.round(twips / 1440 * 25.4 * 10) / 10;
}
function ptToHalfPoints(pt) {
	return Math.round(pt * 2);
}
function halfPointsToPt(hp) {
	return Math.round(hp / 2 * 10) / 10;
}
function ptToTwips(pt) {
	return Math.round(pt * 20);
}
function twipsToPt(twips) {
	return Math.round(twips / 20 * 10) / 10;
}
const xmlParser = new DOMParser();
const xmlSerializer = new XMLSerializer();
function parseXml(xml) {
	return xmlParser.parseFromString(xml, "application/xml");
}
function serializeXml(doc) {
	const out = xmlSerializer.serializeToString(doc);
	return out.startsWith("<?xml") ? out : `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n${out}`;
}
function isElement(node) {
	return node != null && node.nodeType === 1;
}
function localNameOf(el) {
	return el.localName || el.tagName.split(":").pop() || el.tagName;
}
function directChildren(parent, localName) {
	const result = [];
	for (let child = parent.firstChild; child != null; child = child.nextSibling) {
		if (!isElement(child)) continue;
		if (localName === void 0 || localNameOf(child) === localName) result.push(child);
	}
	return result;
}
function firstDirectChild(parent, localName) {
	for (let child = parent.firstChild; child != null; child = child.nextSibling) if (isElement(child) && localNameOf(child) === localName) return child;
}
function getWAttr(el, name$1) {
	if (!el) return void 0;
	const v = el.getAttributeNS(W_NS, name$1) || el.getAttribute(`w:${name$1}`) || el.getAttribute(name$1);
	return v !== null && v !== "" ? v : void 0;
}
function setWAttr(el, name$1, value) {
	el.setAttribute(`w:${name$1}`, value);
}
function removeWAttr(el, name$1) {
	el.removeAttribute(`w:${name$1}`);
	try {
		el.removeAttributeNS(W_NS, name$1);
	} catch {}
}
function createWElement(doc, localName) {
	return doc.createElementNS(W_NS, `w:${localName}`);
}
/**
* Insert or retrieve a direct child inside parent while respecting OOXML schema element order.
*/
function ensureOrderedWChild(doc, parent, localName, order) {
	const existing = firstDirectChild(parent, localName);
	if (existing) return existing;
	const created = createWElement(doc, localName);
	const targetIdx = order.indexOf(localName);
	if (targetIdx >= 0) for (let child = parent.firstChild; child != null; child = child.nextSibling) {
		if (!isElement(child)) continue;
		if (order.indexOf(localNameOf(child)) > targetIdx) {
			parent.insertBefore(created, child);
			return created;
		}
	}
	parent.appendChild(created);
	return created;
}
const PPR_ORDER = [
	"pStyle",
	"keepNext",
	"keepLines",
	"pageBreakBefore",
	"widowControl",
	"numPr",
	"suppressLineNumbers",
	"pBdr",
	"shd",
	"tabs",
	"suppressAutoHyphens",
	"kinsoku",
	"wordWrap",
	"overflowPunct",
	"topLinePunct",
	"autoSpaceDE",
	"autoSpaceDN",
	"bidi",
	"adjustRightInd",
	"snapToGrid",
	"spacing",
	"ind",
	"contextualSpacing",
	"mirrorIndents",
	"suppressOverlap",
	"jc",
	"textDirection",
	"textAlignment",
	"outlineLvl",
	"rPr",
	"sectPr",
	"pPrChange"
];
const RPR_ORDER = [
	"rStyle",
	"rFonts",
	"b",
	"bCs",
	"i",
	"iCs",
	"caps",
	"smallCaps",
	"strike",
	"dstrike",
	"outline",
	"shadow",
	"emboss",
	"imprint",
	"noProof",
	"snapToGrid",
	"vanish",
	"webHidden",
	"color",
	"spacing",
	"w",
	"kern",
	"position",
	"sz",
	"szCs",
	"highlight",
	"u",
	"effect",
	"bdr",
	"shd",
	"fitText",
	"vertAlign",
	"rtl",
	"cs",
	"em",
	"lang",
	"eastAsianLayout",
	"specVanish",
	"rPrChange"
];
const SECTPR_ORDER = [
	"headerReference",
	"footerReference",
	"footnotePr",
	"endnotePr",
	"type",
	"pgSz",
	"pgMar",
	"paperSrc",
	"pgBorders",
	"lnNumType",
	"pgNumType",
	"cols",
	"formProt",
	"vAlign",
	"noEndnote",
	"titlePg",
	"textDirection",
	"bidi",
	"rtlGutter",
	"docGrid",
	"printerSettings",
	"sectPrChange"
];
function parseRPr(rPr) {
	if (!rPr) return {};
	const out = {};
	const rFonts = firstDirectChild(rPr, "rFonts");
	if (rFonts) {
		const eastAsia = getWAttr(rFonts, "eastAsia");
		const ascii = getWAttr(rFonts, "ascii") ?? getWAttr(rFonts, "hAnsi");
		if (eastAsia) out.zhFont = eastAsia;
		if (ascii) out.enFont = ascii;
	}
	const sz = firstDirectChild(rPr, "sz");
	if (sz) {
		const val = Number(getWAttr(sz, "val"));
		if (Number.isFinite(val) && val > 0) out.fontSizePt = halfPointsToPt(val);
	}
	const b = firstDirectChild(rPr, "b");
	if (b) {
		const val = getWAttr(b, "val");
		out.bold = val !== "0" && val !== "false";
	}
	return out;
}
function parsePPr(pPr) {
	if (!pPr) return {};
	const out = {};
	const jc = firstDirectChild(pPr, "jc");
	if (jc) {
		const val = getWAttr(jc, "val");
		if (val) out.align = val;
	}
	const spacing = firstDirectChild(pPr, "spacing");
	if (spacing) {
		const lineRule = getWAttr(spacing, "lineRule");
		const lineRaw = Number(getWAttr(spacing, "line"));
		if (lineRule) out.lineRule = lineRule;
		if (Number.isFinite(lineRaw) && lineRaw > 0) if (lineRule === "exact" || lineRule === "atLeast") out.linePt = twipsToPt(lineRaw);
		else out.lineMultiple = Math.round(lineRaw / 240 * 100) / 100;
	}
	const ind = firstDirectChild(pPr, "ind");
	if (ind) {
		const flChars = Number(getWAttr(ind, "firstLineChars"));
		if (Number.isFinite(flChars)) out.firstLineChars = Math.round(flChars / 100 * 10) / 10;
		const fl = Number(getWAttr(ind, "firstLine"));
		if (Number.isFinite(fl)) out.firstLinePt = twipsToPt(fl);
	}
	return {
		...out,
		...parseRPr(firstDirectChild(pPr, "rPr"))
	};
}
function parseStyles(stylesDoc) {
	const defaultStyle = {};
	const stylesById = /* @__PURE__ */ new Map();
	if (!stylesDoc?.documentElement) return {
		defaultStyle,
		stylesById
	};
	const docDefaults = firstDirectChild(stylesDoc.documentElement, "docDefaults");
	if (docDefaults) {
		const rPrDefault = firstDirectChild(docDefaults, "rPrDefault");
		const pPrDefault = firstDirectChild(docDefaults, "pPrDefault");
		Object.assign(defaultStyle, parsePPr(pPrDefault ? firstDirectChild(pPrDefault, "pPr") : void 0), parseRPr(rPrDefault ? firstDirectChild(rPrDefault, "rPr") : void 0));
	}
	for (const styleEl of directChildren(stylesDoc.documentElement, "style")) {
		const id = getWAttr(styleEl, "styleId");
		if (!id) continue;
		const parsed = {
			...parsePPr(firstDirectChild(styleEl, "pPr")),
			...parseRPr(firstDirectChild(styleEl, "rPr"))
		};
		stylesById.set(id, parsed);
		if (getWAttr(styleEl, "type") === "paragraph" && getWAttr(styleEl, "default") === "1") Object.assign(defaultStyle, parsed);
	}
	return {
		defaultStyle,
		stylesById
	};
}
async function loadDocx(data) {
	const zip = await JSZip.loadAsync(data);
	const docEntry = zip.file("word/document.xml");
	if (!docEntry) throw new Error("无效的 .docx 文件：缺少 word/document.xml");
	const documentXml = parseXml(await docEntry.async("string"));
	const stylesEntry = zip.file("word/styles.xml");
	const stylesXml = stylesEntry ? parseXml(await stylesEntry.async("string")) : void 0;
	const commentsEntry = zip.file("word/comments.xml");
	const commentsXml = commentsEntry ? parseXml(await commentsEntry.async("string")) : void 0;
	const ctEntry = zip.file("[Content_Types].xml");
	const contentTypesXml = ctEntry ? parseXml(await ctEntry.async("string")) : parseXml(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="${CONTENT_TYPES_NS}">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`);
	const relsEntry = zip.file("word/_rels/document.xml.rels");
	const documentRelsXml = relsEntry ? parseXml(await relsEntry.async("string")) : parseXml(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="${PKG_RELS_NS}"/>`);
	const { defaultStyle, stylesById } = parseStyles(stylesXml);
	return {
		zip,
		documentXml,
		stylesXml,
		commentsXml,
		contentTypesXml,
		documentRelsXml,
		defaultStyle,
		stylesById
	};
}
async function saveDocx(handle) {
	handle.zip.file("word/document.xml", serializeXml(handle.documentXml));
	if (handle.stylesXml) handle.zip.file("word/styles.xml", serializeXml(handle.stylesXml));
	if (handle.commentsXml) handle.zip.file("word/comments.xml", serializeXml(handle.commentsXml));
	handle.zip.file("[Content_Types].xml", serializeXml(handle.contentTypesXml));
	handle.zip.file("word/_rels/document.xml.rels", serializeXml(handle.documentRelsXml));
	return handle.zip.generateAsync({
		type: "uint8array",
		compression: "DEFLATE"
	});
}
function getBodyElement(doc) {
	const root = doc.documentElement;
	if (!root) throw new Error("document.xml 缺少根节点");
	const body = firstDirectChild(root, "body");
	if (!body) throw new Error("document.xml 缺少 w:body 节点");
	return body;
}
function getBodyParagraphs(doc) {
	return directChildren(getBodyElement(doc), "p");
}
/**
* Extract ordered Track Changes segments (<w:del>, <w:ins>, and normal runs)
* so the UI can render Word-style inline revision marks and side-by-side comparison.
*/
function extractParagraphRevision(pEl) {
	const segments = [];
	const pushSeg = (kind, text, author, date) => {
		if (!text) return;
		const prev = segments[segments.length - 1];
		if (prev && prev.kind === kind && prev.author === author && prev.date === date) {
			prev.text += text;
			return;
		}
		segments.push({
			kind,
			text,
			...author ? { author } : {},
			...date ? { date } : {}
		});
	};
	const walk = (node, kind, author, date) => {
		if (!isElement(node)) return;
		const name$1 = localNameOf(node);
		if (name$1 === "pPr" || name$1 === "rPr" || name$1 === "instrText") return;
		if (name$1 === "del") {
			const a = getWAttr(node, "author");
			const d = getWAttr(node, "date");
			for (let c = node.firstChild; c != null; c = c.nextSibling) walk(c, "del", a, d);
			return;
		}
		if (name$1 === "ins") {
			const a = getWAttr(node, "author");
			const d = getWAttr(node, "date");
			for (let c = node.firstChild; c != null; c = c.nextSibling) walk(c, "ins", a, d);
			return;
		}
		if (name$1 === "t" || name$1 === "delText") {
			pushSeg(kind, node.textContent ?? "", author, date);
			return;
		}
		if (name$1 === "tab") {
			pushSeg(kind, "	", author, date);
			return;
		}
		if (name$1 === "br" || name$1 === "cr") {
			pushSeg(kind, "\n", author, date);
			return;
		}
		for (let c = node.firstChild; c != null; c = c.nextSibling) walk(c, kind, author, date);
	};
	for (let child = pEl.firstChild; child != null; child = child.nextSibling) walk(child, "normal");
	let originalText = "";
	let revisedText = "";
	for (const seg of segments) if (seg.kind === "normal") {
		originalText += seg.text;
		revisedText += seg.text;
	} else if (seg.kind === "del") originalText += seg.text;
	else if (seg.kind === "ins") revisedText += seg.text;
	return {
		originalText,
		revisedText,
		segments
	};
}
/**
* Extract visible text of a paragraph (ignores deleted text inside w:del).
*/
function extractParagraphText(pEl) {
	return extractParagraphRevision(pEl).revisedText;
}
/**
* Read effective formatting for a paragraph (combining docDefaults, paragraph style, pPr, and dominant run rPr).
*/
function readParagraphFormatting(pEl, handle) {
	const pPr = firstDirectChild(pEl, "pPr");
	const styleId = getWAttr(pPr ? firstDirectChild(pPr, "pStyle") : void 0, "val");
	const styleProps = styleId ? handle.stylesById.get(styleId) : void 0;
	const ownPPr = parsePPr(pPr);
	let runProps = {};
	const runs = [];
	for (let child = pEl.firstChild; child != null; child = child.nextSibling) {
		if (!isElement(child)) continue;
		const name$1 = localNameOf(child);
		if (name$1 === "r") runs.push(child);
		else if (name$1 === "ins") for (const r of directChildren(child, "r")) runs.push(r);
	}
	for (const r of runs) {
		if (directChildren(r, "t").map((t) => t.textContent ?? "").join("").trim() === "") continue;
		runProps = parseRPr(firstDirectChild(r, "rPr"));
		if (runProps.zhFont || runProps.fontSizePt) break;
	}
	return {
		...handle.defaultStyle,
		...styleProps,
		...ownPPr,
		...runProps
	};
}
function ensureContentTypeOverride(contentTypesXml, partName, contentType) {
	const root = contentTypesXml.documentElement;
	if (!root) return;
	for (const el of directChildren(root, "Override")) if (el.getAttribute("PartName") === partName) return;
	const ov = contentTypesXml.createElementNS(CONTENT_TYPES_NS, "Override");
	ov.setAttribute("PartName", partName);
	ov.setAttribute("ContentType", contentType);
	root.appendChild(ov);
}
function ensureDocumentRel(relsXml, type, target) {
	const root = relsXml.documentElement;
	if (!root) throw new Error("document.xml.rels 缺少根节点");
	let maxNum = 0;
	for (const rel$1 of directChildren(root, "Relationship")) {
		if (rel$1.getAttribute("Type") === type && rel$1.getAttribute("Target") === target) {
			const existingId = rel$1.getAttribute("Id");
			if (existingId) return existingId;
		}
		const id = rel$1.getAttribute("Id") ?? "";
		const m = /^rId(\d+)$/.exec(id);
		if (m) maxNum = Math.max(maxNum, Number(m[1]));
	}
	const newId = `rId${maxNum + 1}`;
	const rel = relsXml.createElementNS(PKG_RELS_NS, "Relationship");
	rel.setAttribute("Id", newId);
	rel.setAttribute("Type", type);
	rel.setAttribute("Target", target);
	root.appendChild(rel);
	return newId;
}
function hasNonTextMediaInRun(rEl) {
	for (let child = rEl.firstChild; child != null; child = child.nextSibling) {
		if (!isElement(child)) continue;
		const name$1 = localNameOf(child);
		if (name$1 === "drawing" || name$1 === "pict" || name$1 === "object" || name$1 === "fldChar" || name$1 === "instrText") return true;
	}
	return false;
}

//#endregion
//#region ../core/src/ooxml/gbt9704-rules.ts
async function readPageSetup(handle) {
	const sectPr = firstDirectChild(getBodyElement(handle.documentXml), "sectPr");
	let widthMm;
	let heightMm;
	let marginTopMm;
	let marginBottomMm;
	let marginLeftMm;
	let marginRightMm;
	if (sectPr) {
		const pgSz = firstDirectChild(sectPr, "pgSz");
		if (pgSz) {
			const w = Number(getWAttr(pgSz, "w"));
			const h = Number(getWAttr(pgSz, "h"));
			if (Number.isFinite(w) && w > 0) widthMm = twipsToMm(w);
			if (Number.isFinite(h) && h > 0) heightMm = twipsToMm(h);
		}
		const pgMar = firstDirectChild(sectPr, "pgMar");
		if (pgMar) {
			const t = Number(getWAttr(pgMar, "top"));
			const b = Number(getWAttr(pgMar, "bottom"));
			const l = Number(getWAttr(pgMar, "left"));
			const r = Number(getWAttr(pgMar, "right"));
			if (Number.isFinite(t)) marginTopMm = twipsToMm(t);
			if (Number.isFinite(b)) marginBottomMm = twipsToMm(b);
			if (Number.isFinite(l)) marginLeftMm = twipsToMm(l);
			if (Number.isFinite(r)) marginRightMm = twipsToMm(r);
		}
	}
	let hasFooterPageNumber = false;
	let pageNumberDuplex;
	let pageNumberFont;
	let pageNumberSizePt;
	let pageNumberCount = 0;
	let pageNumberDuplicate = false;
	const settingsFile = handle.zip.file("word/settings.xml");
	if (settingsFile) {
		const settingsXml = await settingsFile.async("string");
		pageNumberDuplex = /<w:evenAndOddHeaders(?:\s[^>]*)?(?:\/>|>)/i.test(settingsXml);
	} else pageNumberDuplex = false;
	const footerFiles = Object.keys(handle.zip.files).filter((k) => /^word\/footer\d*\.xml$/i.test(k));
	for (const fname of footerFiles) {
		const file = handle.zip.file(fname);
		if (!file) continue;
		const xml = await file.async("string");
		const pageMatches = xml.match(/\bPAGE\b|<w:pgNum\b/gi);
		if (pageMatches && pageMatches.length > 0) {
			hasFooterPageNumber = true;
			pageNumberCount = Math.max(pageNumberCount, pageMatches.length);
			if (pageMatches.length > 1) pageNumberDuplicate = true;
			if (!pageNumberFont) {
				const fontMatch = /w:eastAsia="([^"]+)"|w:ascii="([^"]+)"/i.exec(xml);
				pageNumberFont = fontMatch?.[1] || fontMatch?.[2];
			}
			if (pageNumberSizePt === void 0) {
				const szMatch = /<w:sz\s+[^>]*w:val="(\d+)"/i.exec(xml);
				if (szMatch) {
					const hp = Number(szMatch[1]);
					if (Number.isFinite(hp) && hp > 0) pageNumberSizePt = Math.round(hp / 2 * 10) / 10;
				}
			}
		}
	}
	return {
		widthMm,
		heightMm,
		marginTopMm,
		marginBottomMm,
		marginLeftMm,
		marginRightMm,
		hasFooterPageNumber,
		pageNumberDuplex,
		pageNumberFont,
		pageNumberSizePt,
		pageNumberDuplicate,
		pageNumberCount
	};
}
function readComments(handle, pEls) {
	if (!handle.commentsXml?.documentElement) return [];
	const commentParaMap = /* @__PURE__ */ new Map();
	pEls.forEach((pEl, idx) => {
		const scan = (node) => {
			if (!isElement(node)) return;
			const name$1 = localNameOf(node);
			if (name$1 === "commentRangeStart" || name$1 === "commentReference") {
				const id = getWAttr(node, "id");
				if (id && !commentParaMap.has(id)) commentParaMap.set(id, idx);
			}
			for (let c = node.firstChild; c != null; c = c.nextSibling) scan(c);
		};
		scan(pEl);
	});
	const list = [];
	for (const cEl of directChildren(handle.commentsXml.documentElement, "comment")) {
		const id = getWAttr(cEl, "id") ?? "";
		const author = getWAttr(cEl, "author") ?? "未知作者";
		const date = getWAttr(cEl, "date");
		const text = directChildren(cEl, "p").map(extractParagraphText).join("\n").trim();
		list.push({
			id,
			author,
			date,
			text,
			paragraphIndex: commentParaMap.get(id)
		});
	}
	return list;
}
function paragraphHasTrackedChanges(pEl) {
	for (let child = pEl.firstChild; child != null; child = child.nextSibling) {
		if (!isElement(child)) continue;
		const name$1 = localNameOf(child);
		if (name$1 === "ins" || name$1 === "del") return true;
	}
	return false;
}
function paragraphCommentIds(pEl) {
	const ids = /* @__PURE__ */ new Set();
	const scan = (node) => {
		if (!isElement(node)) return;
		const name$1 = localNameOf(node);
		if (name$1 === "commentRangeStart" || name$1 === "commentReference") {
			const id = getWAttr(node, "id");
			if (id) ids.add(id);
		}
		for (let c = node.firstChild; c != null; c = c.nextSibling) scan(c);
	};
	scan(pEl);
	return [...ids];
}
async function inspectDocxHandle(handle, filePath, template) {
	const page = await readPageSetup(handle);
	const pEls = getBodyParagraphs(handle.documentXml);
	const rawTexts = pEls.map(extractParagraphText);
	const roles = classifyParagraphs(rawTexts, template);
	const comments = readComments(handle, pEls);
	return inspectDocumentSnapshot({
		filePath,
		page,
		paragraphs: pEls.map((pEl, index) => {
			const fmt = readParagraphFormatting(pEl, handle);
			const rev = extractParagraphRevision(pEl);
			return {
				index,
				text: rawTexts[index] ?? "",
				originalText: rev.originalText,
				revisedText: rev.revisedText,
				segments: rev.segments,
				role: roles[index] ?? "body",
				align: fmt.align,
				zhFont: fmt.zhFont,
				enFont: fmt.enFont,
				fontSizePt: fmt.fontSizePt,
				bold: fmt.bold,
				lineRule: fmt.lineRule,
				linePt: fmt.linePt,
				lineMultiple: fmt.lineMultiple,
				firstLineChars: fmt.firstLineChars,
				firstLinePt: fmt.firstLinePt,
				hasTrackedChanges: paragraphHasTrackedChanges(pEl),
				commentIds: paragraphCommentIds(pEl)
			};
		}),
		comments
	}, template);
}
async function inspectDocxBuffer(buffer, filePath, template) {
	return inspectDocxHandle(await loadDocx(buffer), filePath, template ?? findBuiltinTemplate("gbt9704"));
}
/**
* Extract a reusable custom FormatTemplate from an existing reference .docx file.
*/
async function extractTemplateFromDocx(buffer, templateName) {
	const base = cloneTemplate(findBuiltinTemplate("gbt9704"));
	const inspect = await inspectDocxHandle(await loadDocx(buffer), "reference.docx", base);
	base.id = `custom-${Date.now()}`;
	base.name = templateName.trim() || "从文档提取的自定义模板";
	base.badge = "文档提取";
	base.description = "从参考文档自动提取的版心、正文与标题规范。";
	base.builtin = false;
	base.category = "custom";
	if (inspect.page.marginTopMm !== void 0) base.page.marginTopMm = inspect.page.marginTopMm;
	if (inspect.page.marginBottomMm !== void 0) base.page.marginBottomMm = inspect.page.marginBottomMm;
	if (inspect.page.marginLeftMm !== void 0) base.page.marginLeftMm = inspect.page.marginLeftMm;
	if (inspect.page.marginRightMm !== void 0) base.page.marginRightMm = inspect.page.marginRightMm;
	const bodyParas = inspect.paragraphs.filter((p) => p.role === "body" && p.text.trim().length > 10);
	if (bodyParas.length > 0) {
		const sample = bodyParas[0];
		if (sample.zhFont) base.body.zhFont = sample.zhFont;
		if (sample.enFont) base.body.enFont = sample.enFont;
		if (sample.fontSizePt) base.body.fontSizePt = sample.fontSizePt;
		if (sample.lineRule === "exact" && sample.linePt) {
			base.body.lineRule = "exact";
			base.body.lineValue = sample.linePt;
		} else if (sample.lineMultiple) {
			base.body.lineRule = "multiple";
			base.body.lineValue = sample.lineMultiple;
		}
		if (sample.firstLineChars !== void 0) base.body.firstLineChars = sample.firstLineChars;
		if (sample.align === "both" || sample.align === "left") base.body.align = sample.align;
	}
	const titlePara = inspect.paragraphs.find((p) => p.role === "title");
	const titleRule = base.headings.find((h) => h.level === 0);
	if (titlePara && titleRule) {
		if (titlePara.zhFont) titleRule.zhFont = titlePara.zhFont;
		if (titlePara.fontSizePt) titleRule.fontSizePt = titlePara.fontSizePt;
		if (titlePara.bold !== void 0) titleRule.bold = titlePara.bold;
	}
	return base;
}

//#endregion
//#region ../core/src/ooxml/track-changes.ts
function nextRevisionId(doc) {
	let maxId = 0;
	const walk = (node) => {
		if (!isElement(node)) return;
		const name$1 = localNameOf(node);
		if (name$1 === "ins" || name$1 === "del" || name$1 === "commentRangeStart" || name$1 === "commentRangeEnd") {
			const id = Number(getWAttr(node, "id"));
			if (Number.isFinite(id)) maxId = Math.max(maxId, id);
		}
		for (let c = node.firstChild; c != null; c = c.nextSibling) walk(c);
	};
	if (doc.documentElement) walk(doc.documentElement);
	return maxId + 1;
}
function ensureCommentsXml(handle) {
	if (!handle.commentsXml) handle.commentsXml = parseXml(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:comments xmlns:w="${W_NS}"/>`);
	ensureContentTypeOverride(handle.contentTypesXml, "/word/comments.xml", COMMENTS_CONTENT_TYPE);
	ensureDocumentRel(handle.documentRelsXml, COMMENTS_REL_TYPE, "comments.xml");
	return handle.commentsXml;
}
function nextCommentId(commentsXml) {
	let maxId = -1;
	if (commentsXml.documentElement) for (const cEl of directChildren(commentsXml.documentElement, "comment")) {
		const id = Number(getWAttr(cEl, "id"));
		if (Number.isFinite(id)) maxId = Math.max(maxId, id);
	}
	return maxId + 1;
}
const rPrSerializer = new XMLSerializer();
const EMPTY_RUN_STYLE = {
	rPr: void 0,
	key: ""
};
function getRunStyle(rEl) {
	const rPr = firstDirectChild(rEl, "rPr");
	if (!rPr) return EMPTY_RUN_STYLE;
	const cloned = rPr.cloneNode(true);
	return {
		rPr: cloned,
		key: rPrSerializer.serializeToString(cloned)
	};
}
/**
* Extract visible text of a paragraph alongside per-character original <w:rPr>
* so edits/comments preserve run-level formatting (e.g., bold lead-in phrases
* followed by normal body text).
*/
function extractStyledVisibleText(pEl) {
	let text = "";
	const styles = [];
	const appendChars = (chunk, style) => {
		if (!chunk) return;
		text += chunk;
		for (let i = 0; i < chunk.length; i++) styles.push(style);
	};
	const walk = (node, currentStyle) => {
		if (!isElement(node)) return;
		const name$1 = localNameOf(node);
		if (name$1 === "pPr" || name$1 === "rPr" || name$1 === "del" || name$1 === "instrText") return;
		if (name$1 === "r") {
			if (firstDirectChild(node, "commentReference") || hasNonTextMediaInRun(node)) return;
			const style = getRunStyle(node);
			for (let c = node.firstChild; c != null; c = c.nextSibling) walk(c, style);
			return;
		}
		if (name$1 === "t") {
			appendChars(node.textContent ?? "", currentStyle);
			return;
		}
		if (name$1 === "tab") {
			appendChars("	", currentStyle);
			return;
		}
		if (name$1 === "br" || name$1 === "cr") {
			appendChars("\n", currentStyle);
			return;
		}
		for (let c = node.firstChild; c != null; c = c.nextSibling) walk(c, currentStyle);
	};
	for (let child = pEl.firstChild; child != null; child = child.nextSibling) walk(child, EMPTY_RUN_STYLE);
	return {
		text,
		styles
	};
}
function dominantRunStyle(styles) {
	if (styles.length === 0) return void 0;
	const counts = /* @__PURE__ */ new Map();
	let best;
	for (const s of styles) {
		const entry = counts.get(s.key);
		const next = entry ? {
			style: entry.style,
			count: entry.count + 1
		} : {
			style: s,
			count: 1
		};
		counts.set(s.key, next);
		if (!best || next.count > best.count) best = next;
	}
	return best?.style;
}
function createTextNodeRun(doc, text, templateRPr, deleted = false) {
	const r = createWElement(doc, "r");
	if (templateRPr) r.appendChild(templateRPr.cloneNode(true));
	const tag = deleted ? "delText" : "t";
	const tokens = text.split(/(\t|\n)/);
	for (const tok of tokens) {
		if (!tok) continue;
		if (tok === "	") r.appendChild(createWElement(doc, "tab"));
		else if (tok === "\n") r.appendChild(createWElement(doc, "br"));
		else {
			const t = createWElement(doc, tag);
			if (/^\s|\s$|\s{2,}/.test(tok)) t.setAttributeNS(XML_NS, "xml:space", "preserve");
			t.textContent = tok;
			r.appendChild(t);
		}
	}
	return r;
}
function createStyledRuns(doc, text, styles, deleted = false) {
	if (!text) return [];
	const runs = [];
	let groupStart = 0;
	let groupStyle = styles[0];
	for (let i = 1; i <= text.length; i++) {
		const curStyle = i < text.length ? styles[i] : void 0;
		if (!(i < text.length && (curStyle?.key ?? "") === (groupStyle?.key ?? ""))) {
			const chunk = text.slice(groupStart, i);
			if (chunk) runs.push(createTextNodeRun(doc, chunk, groupStyle?.rPr, deleted));
			groupStart = i;
			groupStyle = curStyle;
		}
	}
	return runs;
}
/**
* Append a comment entry to word/comments.xml and return its numeric id.
*/
function registerCommentEntry(handle, commentText, author, dateIso) {
	const commentsDoc = ensureCommentsXml(handle);
	const id = nextCommentId(commentsDoc);
	const commentEl = createWElement(commentsDoc, "comment");
	setWAttr(commentEl, "id", String(id));
	setWAttr(commentEl, "author", author);
	setWAttr(commentEl, "date", dateIso);
	setWAttr(commentEl, "initials", author.slice(0, 2));
	const p = createWElement(commentsDoc, "p");
	const r = createWElement(commentsDoc, "r");
	const t = createWElement(commentsDoc, "t");
	t.setAttributeNS(XML_NS, "xml:space", "preserve");
	t.textContent = commentText;
	r.appendChild(t);
	p.appendChild(r);
	commentEl.appendChild(p);
	commentsDoc.documentElement.appendChild(commentEl);
	return id;
}
function appendCommentAnchorsToParagraph(doc, pEl, commentId, startRef, endAfterRef) {
	const rangeStart = createWElement(doc, "commentRangeStart");
	setWAttr(rangeStart, "id", String(commentId));
	const rangeEnd = createWElement(doc, "commentRangeEnd");
	setWAttr(rangeEnd, "id", String(commentId));
	const refRun = createWElement(doc, "r");
	const refEl = createWElement(doc, "commentReference");
	setWAttr(refEl, "id", String(commentId));
	refRun.appendChild(refEl);
	if (startRef && endAfterRef) {
		pEl.insertBefore(rangeStart, startRef);
		const after = endAfterRef.nextSibling;
		pEl.insertBefore(rangeEnd, after);
		pEl.insertBefore(refRun, after);
		return;
	}
	const pPr = firstDirectChild(pEl, "pPr");
	const firstContent = pPr ? pPr.nextSibling : pEl.firstChild;
	if (firstContent) pEl.insertBefore(rangeStart, firstContent);
	else pEl.appendChild(rangeStart);
	pEl.appendChild(rangeEnd);
	pEl.appendChild(refRun);
}
/**
* Add a comment to an entire paragraph (or a specific substring span inside it) without altering text.
*/
function addParagraphComment(handle, pEl, commentText, options) {
	const dateIso = options.dateIso ?? (/* @__PURE__ */ new Date()).toISOString();
	const commentId = registerCommentEntry(handle, commentText, options.author, dateIso);
	const doc = handle.documentXml;
	if (options.targetSpan && options.targetSpan.trim() !== "") {
		const { text: fullText, styles } = extractStyledVisibleText(pEl);
		const spanIdx = fullText.indexOf(options.targetSpan);
		const hasMedia = directChildren(pEl, "r").some(hasNonTextMediaInRun);
		const hasRevisions = firstDirectChild(pEl, "ins") !== void 0 || firstDirectChild(pEl, "del") !== void 0;
		if (spanIdx >= 0 && !hasMedia && !hasRevisions) {
			const spanEnd = spanIdx + options.targetSpan.length;
			const before = fullText.slice(0, spanIdx);
			const matched = fullText.slice(spanIdx, spanEnd);
			const after = fullText.slice(spanEnd);
			const toRemove = [];
			for (let child = pEl.firstChild; child != null; child = child.nextSibling) {
				if (!isElement(child)) continue;
				if (localNameOf(child) === "r") {
					if (firstDirectChild(child, "commentReference")) continue;
					toRemove.push(child);
				}
			}
			for (const n of toRemove) pEl.removeChild(n);
			if (before) for (const r of createStyledRuns(doc, before, styles.slice(0, spanIdx), false)) pEl.appendChild(r);
			const matchedRuns = createStyledRuns(doc, matched, styles.slice(spanIdx, spanEnd), false);
			for (const r of matchedRuns) pEl.appendChild(r);
			if (after) for (const r of createStyledRuns(doc, after, styles.slice(spanEnd), false)) pEl.appendChild(r);
			const firstMatched = matchedRuns[0];
			const lastMatched = matchedRuns[matchedRuns.length - 1];
			appendCommentAnchorsToParagraph(doc, pEl, commentId, firstMatched, lastMatched);
			return commentId;
		}
	}
	appendCommentAnchorsToParagraph(doc, pEl, commentId);
	return commentId;
}
/**
* Apply text replacement to a paragraph either as OOXML Track Changes (<w:del>/<w:ins>) or clean replacement.
* Supports targeting either the whole paragraph or a substring `targetSpan`.
* Preserves per-run formatting (<w:rPr>, e.g., bold lead-in phrases followed by normal body text).
*/
function applyParagraphTextEdit(handle, pEl, params) {
	const { text: fullText, styles } = extractStyledVisibleText(pEl);
	const dateIso = params.dateIso ?? (/* @__PURE__ */ new Date()).toISOString();
	let spanStart = 0;
	let spanEnd = fullText.length;
	let prefix = "";
	let oldTarget = fullText;
	let suffix = "";
	if (params.targetSpan && params.targetSpan.trim() !== "") {
		const idx = fullText.indexOf(params.targetSpan);
		if (idx < 0) return { changed: false };
		spanStart = idx;
		spanEnd = idx + params.targetSpan.length;
		prefix = fullText.slice(0, spanStart);
		oldTarget = fullText.slice(spanStart, spanEnd);
		suffix = fullText.slice(spanEnd);
	}
	if (oldTarget === params.newText) {
		if (params.comment) return {
			changed: false,
			commentId: addParagraphComment(handle, pEl, params.comment, {
				author: params.author,
				dateIso,
				targetSpan: params.targetSpan
			})
		};
		return { changed: false };
	}
	const doc = handle.documentXml;
	const prefixStyles = styles.slice(0, spanStart);
	const targetStyles = styles.slice(spanStart, spanEnd);
	const suffixStyles = styles.slice(spanEnd);
	const preservedMedia = [];
	const toRemove = [];
	for (let child = pEl.firstChild; child != null; child = child.nextSibling) {
		if (!isElement(child)) continue;
		const name$1 = localNameOf(child);
		if (name$1 === "pPr" || name$1 === "commentRangeStart" || name$1 === "commentRangeEnd") continue;
		if (name$1 === "r" && firstDirectChild(child, "commentReference")) continue;
		if (name$1 === "r" && hasNonTextMediaInRun(child)) {
			preservedMedia.push(child);
			continue;
		}
		if (name$1 === "r" || name$1 === "ins" || name$1 === "del") toRemove.push(child);
	}
	for (const n of toRemove) pEl.removeChild(n);
	const insertedNodes = [];
	const appendContent = (el) => {
		pEl.appendChild(el);
		insertedNodes.push(el);
	};
	if (prefix) for (const r of createStyledRuns(doc, prefix, prefixStyles, false)) pEl.appendChild(r);
	let revId = nextRevisionId(doc);
	const parts = diffChars(oldTarget, params.newText);
	let oldPos = 0;
	let lastRemovedStyle;
	for (const part of parts) {
		if (!part.value) continue;
		if (part.removed) {
			const partStyles = targetStyles.slice(oldPos, oldPos + part.value.length);
			oldPos += part.value.length;
			if (part.value.trim() !== "") lastRemovedStyle = dominantRunStyle(partStyles);
			if (params.mode === "track-changes") {
				const del = createWElement(doc, "del");
				setWAttr(del, "id", String(revId++));
				setWAttr(del, "author", params.author);
				setWAttr(del, "date", dateIso);
				for (const r of createStyledRuns(doc, part.value, partStyles, true)) del.appendChild(r);
				appendContent(del);
			}
		} else if (part.added) {
			const insStyle = lastRemovedStyle ?? targetStyles[oldPos] ?? (oldPos > 0 ? targetStyles[oldPos - 1] : void 0) ?? styles[spanStart] ?? (spanStart > 0 ? styles[spanStart - 1] : void 0);
			lastRemovedStyle = void 0;
			if (params.mode === "track-changes") {
				const ins = createWElement(doc, "ins");
				setWAttr(ins, "id", String(revId++));
				setWAttr(ins, "author", params.author);
				setWAttr(ins, "date", dateIso);
				ins.appendChild(createTextNodeRun(doc, part.value, insStyle?.rPr, false));
				appendContent(ins);
			} else appendContent(createTextNodeRun(doc, part.value, insStyle?.rPr, false));
		} else {
			const partStyles = targetStyles.slice(oldPos, oldPos + part.value.length);
			oldPos += part.value.length;
			lastRemovedStyle = void 0;
			for (const r of createStyledRuns(doc, part.value, partStyles, false)) appendContent(r);
		}
	}
	if (suffix) for (const r of createStyledRuns(doc, suffix, suffixStyles, false)) pEl.appendChild(r);
	for (const m of preservedMedia) if (!m.parentNode) pEl.appendChild(m);
	let commentId;
	if (params.comment && params.comment.trim() !== "") {
		commentId = registerCommentEntry(handle, params.comment, params.author, dateIso);
		const first = insertedNodes[0];
		const last = insertedNodes[insertedNodes.length - 1];
		appendCommentAnchorsToParagraph(doc, pEl, commentId, first, last);
	}
	return {
		changed: true,
		commentId
	};
}
/**
* Produce an in-memory .docx representing the clean ORIGINAL document before any
* Track Changes (<w:ins> removed, <w:del> unwrapped with <w:delText> converted back to <w:t>),
* preserving 100% of authentic Word fonts, styles, tables, images and layout.
*/
async function revertTrackedChangesToOriginalBuffer(buffer) {
	const handle = await loadDocx(buffer);
	const doc = handle.documentXml;
	const body = getBodyElement(doc);
	const transformNode = (parent) => {
		const children = [];
		for (let c = parent.firstChild; c != null; c = c.nextSibling) children.push(c);
		for (const child of children) {
			if (!isElement(child)) continue;
			const name$1 = localNameOf(child);
			if (name$1 === "ins") {
				parent.removeChild(child);
				continue;
			}
			if (name$1 === "del") {
				const innerNodes = [];
				for (let d = child.firstChild; d != null; d = d.nextSibling) innerNodes.push(d);
				for (const inner of innerNodes) {
					if (isElement(inner)) {
						const convertDelText = (el) => {
							const kids = [];
							for (let k = el.firstChild; k != null; k = k.nextSibling) kids.push(k);
							for (const k of kids) {
								if (!isElement(k)) continue;
								if (localNameOf(k) === "delText") {
									const t = createWElement(doc, "t");
									const text = k.textContent ?? "";
									if (/^\s|\s$|\s{2,}/.test(text)) t.setAttributeNS(XML_NS, "xml:space", "preserve");
									t.textContent = text;
									el.replaceChild(t, k);
								} else convertDelText(k);
							}
						};
						convertDelText(inner);
					}
					parent.insertBefore(inner, child);
				}
				parent.removeChild(child);
				continue;
			}
			transformNode(child);
		}
	};
	transformNode(body);
	return saveDocx(handle);
}

//#endregion
//#region ../core/src/ooxml/gbt9704-fixer.ts
function applyRunFormatting(doc, rEl, spec) {
	if (hasNonTextMediaInRun(rEl)) return;
	const rPr = ensureOrderedWChild(doc, rEl, "rPr", RPR_ORDER);
	const rFonts = ensureOrderedWChild(doc, rPr, "rFonts", RPR_ORDER);
	setWAttr(rFonts, "eastAsia", spec.zhFont);
	setWAttr(rFonts, "ascii", spec.enFont);
	setWAttr(rFonts, "hAnsi", spec.enFont);
	setWAttr(rFonts, "cs", spec.enFont);
	const szVal = String(ptToHalfPoints(spec.fontSizePt));
	setWAttr(ensureOrderedWChild(doc, rPr, "sz", RPR_ORDER), "val", szVal);
	setWAttr(ensureOrderedWChild(doc, rPr, "szCs", RPR_ORDER), "val", szVal);
	const existingB = firstDirectChild(rPr, "b");
	if (spec.bold) removeWAttr(ensureOrderedWChild(doc, rPr, "b", RPR_ORDER), "val");
	else if (existingB) rPr.removeChild(existingB);
}
function applyParagraphFormatting(doc, pEl, spec) {
	const pPr = ensureOrderedWChild(doc, pEl, "pPr", PPR_ORDER);
	const spacing = ensureOrderedWChild(doc, pPr, "spacing", PPR_ORDER);
	if (spec.lineRule === "exact") {
		setWAttr(spacing, "line", String(ptToTwips(spec.lineValue)));
		setWAttr(spacing, "lineRule", "exact");
	} else {
		setWAttr(spacing, "line", String(Math.round(spec.lineValue * 240)));
		setWAttr(spacing, "lineRule", "auto");
	}
	setWAttr(spacing, "before", String(ptToTwips(spec.spaceBeforePt ?? 0)));
	setWAttr(spacing, "after", String(ptToTwips(spec.spaceAfterPt ?? 0)));
	const ind = ensureOrderedWChild(doc, pPr, "ind", PPR_ORDER);
	if (spec.firstLineChars > 0) {
		setWAttr(ind, "firstLineChars", String(Math.round(spec.firstLineChars * 100)));
		setWAttr(ind, "firstLine", String(ptToTwips(spec.firstLineChars * spec.fontSizePt)));
	} else {
		setWAttr(ind, "firstLineChars", "0");
		setWAttr(ind, "firstLine", "0");
	}
	removeWAttr(ind, "hanging");
	removeWAttr(ind, "hangingChars");
	setWAttr(ensureOrderedWChild(doc, pPr, "jc", PPR_ORDER), "val", spec.align);
	const pRPr = ensureOrderedWChild(doc, pPr, "rPr", PPR_ORDER);
	const pRFonts = ensureOrderedWChild(doc, pRPr, "rFonts", RPR_ORDER);
	setWAttr(pRFonts, "eastAsia", spec.zhFont);
	setWAttr(pRFonts, "ascii", spec.enFont);
	setWAttr(pRFonts, "hAnsi", spec.enFont);
	setWAttr(ensureOrderedWChild(doc, pRPr, "sz", RPR_ORDER), "val", String(ptToHalfPoints(spec.fontSizePt)));
	for (let child = pEl.firstChild; child != null; child = child.nextSibling) {
		if (!isElement(child)) continue;
		const name$1 = localNameOf(child);
		if (name$1 === "r") applyRunFormatting(doc, child, spec);
		else if (name$1 === "ins" || name$1 === "del") for (const r of directChildren(child, "r")) applyRunFormatting(doc, r, spec);
	}
}
function fixPageSetup(handle, template) {
	const doc = handle.documentXml;
	const body = getBodyElement(doc);
	let sectPr = firstDirectChild(body, "sectPr");
	if (!sectPr) {
		sectPr = createWElement(doc, "sectPr");
		body.appendChild(sectPr);
	}
	const dims = PAPER_DIMENSIONS_MM[template.page.paperSize];
	const pgSz = ensureOrderedWChild(doc, sectPr, "pgSz", SECTPR_ORDER);
	setWAttr(pgSz, "w", String(mmToTwips(dims.widthMm)));
	setWAttr(pgSz, "h", String(mmToTwips(dims.heightMm)));
	const pgMar = ensureOrderedWChild(doc, sectPr, "pgMar", SECTPR_ORDER);
	setWAttr(pgMar, "top", String(mmToTwips(template.page.marginTopMm)));
	setWAttr(pgMar, "bottom", String(mmToTwips(template.page.marginBottomMm)));
	setWAttr(pgMar, "left", String(mmToTwips(template.page.marginLeftMm)));
	setWAttr(pgMar, "right", String(mmToTwips(template.page.marginRightMm)));
	setWAttr(pgMar, "header", String(mmToTwips(15)));
	setWAttr(pgMar, "footer", String(mmToTwips(17.5)));
	setWAttr(pgMar, "gutter", "0");
	if (template.page.enableDocGrid) {
		const docGrid = ensureOrderedWChild(doc, sectPr, "docGrid", SECTPR_ORDER);
		setWAttr(docGrid, "type", "linesAndChars");
		const printableMm = dims.heightMm - template.page.marginTopMm - template.page.marginBottomMm;
		const linePitchTwips = Math.round(mmToTwips(printableMm) / Math.max(1, template.page.gridLinesPerPage));
		setWAttr(docGrid, "linePitch", String(linePitchTwips));
		setWAttr(docGrid, "charSpace", "0");
	}
	return 1;
}
const SETTINGS_REL_TYPE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings";
const SETTINGS_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml";
async function setEvenAndOddHeadersSetting(handle, enabled) {
	const existing = handle.zip.file("word/settings.xml");
	let settingsDoc;
	if (existing) settingsDoc = parseXml(await existing.async("string"));
	else {
		if (!enabled) return;
		settingsDoc = parseXml(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:settings xmlns:w="${W_NS}"/>`);
		ensureContentTypeOverride(handle.contentTypesXml, "/word/settings.xml", SETTINGS_CONTENT_TYPE);
		ensureDocumentRel(handle.documentRelsXml, SETTINGS_REL_TYPE, "settings.xml");
	}
	const root = settingsDoc.documentElement;
	if (!root) return;
	const existingNode = firstDirectChild(root, "evenAndOddHeaders");
	if (enabled && !existingNode) {
		const node = createWElement(settingsDoc, "evenAndOddHeaders");
		root.appendChild(node);
	} else if (!enabled && existingNode) root.removeChild(existingNode);
	handle.zip.file("word/settings.xml", serializeXml(settingsDoc));
}
function buildStandardFooterXml(opts) {
	const sizeHp = String(ptToHalfPoints(opts.sizePt));
	const indentTwips = String(ptToTwips(opts.sizePt));
	const indXml = opts.indentSide === "right" ? `<w:ind w:rightChars="100" w:right="${indentTwips}"/>` : opts.indentSide === "left" ? `<w:ind w:leftChars="100" w:left="${indentTwips}"/>` : "";
	const rPrXml = `<w:rPr><w:rFonts w:ascii="${opts.font}" w:hAnsi="${opts.font}" w:eastAsia="${opts.font}" w:cs="${opts.font}"/><w:sz w:val="${sizeHp}"/><w:szCs w:val="${sizeHp}"/></w:rPr>`;
	return parseXml(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="${W_NS}">
  <w:p>
    <w:pPr>${indXml}<w:jc w:val="${opts.align}"/>${rPrXml}</w:pPr>
    ${opts.isGbt ? `<w:r>${rPrXml}<w:t xml:space="preserve">— </w:t></w:r>` : ""}
    <w:r>${rPrXml}<w:fldChar w:fldCharType="begin"/></w:r>
    <w:r>${rPrXml}<w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>
    <w:r>${rPrXml}<w:fldChar w:fldCharType="separate"/></w:r>
    <w:r>${rPrXml}<w:t>1</w:t></w:r>
    <w:r>${rPrXml}<w:fldChar w:fldCharType="end"/></w:r>
    ${opts.isGbt ? `<w:r>${rPrXml}<w:t xml:space="preserve"> —</w:t></w:r>` : ""}
  </w:p>
</w:ftr>`);
}
async function ensureFooterPageNumber(handle, template) {
	if (template.page.pageNumberStyle === "none") return 0;
	const isGbt = template.page.pageNumberStyle === "gbt";
	const isDuplex = template.page.pageNumberDuplex ?? isGbt;
	const font = template.page.pageNumberFont ?? (isGbt ? "宋体" : template.body.enFont);
	const sizePt = template.page.pageNumberSizePt ?? (isGbt ? 14 : 10.5);
	const doc = handle.documentXml;
	const body = getBodyElement(doc);
	const sectPr = firstDirectChild(body, "sectPr") ?? (() => {
		const el = createWElement(doc, "sectPr");
		body.appendChild(el);
		return el;
	})();
	for (const oldRef of directChildren(sectPr, "footerReference")) sectPr.removeChild(oldRef);
	for (const key of Object.keys(handle.zip.files)) if (/^word\/footer\d*\.xml$/i.test(key)) handle.zip.remove(key);
	await setEvenAndOddHeadersSetting(handle, isDuplex);
	const insertFooterRef = (type, rId) => {
		const ref = createWElement(doc, "footerReference");
		setWAttr(ref, "type", type);
		ref.setAttributeNS(R_NS, "r:id", rId);
		const firstChild = sectPr.firstChild;
		if (firstChild) sectPr.insertBefore(ref, firstChild);
		else sectPr.appendChild(ref);
	};
	if (isDuplex) {
		const oddDoc = buildStandardFooterXml({
			isGbt,
			font,
			sizePt,
			align: "right",
			indentSide: "right"
		});
		const evenDoc = buildStandardFooterXml({
			isGbt,
			font,
			sizePt,
			align: "left",
			indentSide: "left"
		});
		handle.zip.file("word/footer1.xml", serializeXml(oddDoc));
		ensureContentTypeOverride(handle.contentTypesXml, "/word/footer1.xml", FOOTER_CONTENT_TYPE);
		const oddRelId = ensureDocumentRel(handle.documentRelsXml, FOOTER_REL_TYPE, "footer1.xml");
		handle.zip.file("word/footer2.xml", serializeXml(evenDoc));
		ensureContentTypeOverride(handle.contentTypesXml, "/word/footer2.xml", FOOTER_CONTENT_TYPE);
		insertFooterRef("even", ensureDocumentRel(handle.documentRelsXml, FOOTER_REL_TYPE, "footer2.xml"));
		insertFooterRef("default", oddRelId);
	} else {
		const centerDoc = buildStandardFooterXml({
			isGbt,
			font,
			sizePt,
			align: "center",
			indentSide: "none"
		});
		handle.zip.file("word/footer1.xml", serializeXml(centerDoc));
		ensureContentTypeOverride(handle.contentTypesXml, "/word/footer1.xml", FOOTER_CONTENT_TYPE);
		insertFooterRef("default", ensureDocumentRel(handle.documentRelsXml, FOOTER_REL_TYPE, "footer1.xml"));
	}
	return 1;
}
function getHeadingRuleForRole(template, role) {
	if (role === "title") return template.headings.find((h) => h.level === 0);
	if (role === "heading1") return template.headings.find((h) => h.level === 1);
	if (role === "heading2") return template.headings.find((h) => h.level === 2);
	if (role === "heading3") return template.headings.find((h) => h.level === 3);
	if (role === "heading4") return template.headings.find((h) => h.level === 4);
}
async function applyDocxFixesAndEdits(buffer, options) {
	const handle = await loadDocx(buffer);
	const { template } = options;
	const author = options.authorName?.trim() || template.output.authorName || "DSH公文助手";
	const dateIso = (/* @__PURE__ */ new Date()).toISOString();
	const addFormatComments = options.addFormatComments ?? template.output.addFormatComments;
	const allowedCategories = options.fixCategories ? new Set(options.fixCategories) : void 0;
	const allowCat = (cat) => !allowedCategories || allowedCategories.has(cat);
	let formatFixesApplied = 0;
	let contentEditsApplied = 0;
	let commentsAdded = 0;
	const initialParagraphs = getBodyParagraphs(handle.documentXml);
	const roles = classifyParagraphs(initialParagraphs.map(extractParagraphText), template);
	if (options.suggestions && options.suggestions.length > 0) for (const edit of options.suggestions) {
		const pEl = initialParagraphs[edit.paragraphIndex];
		if (!pEl) continue;
		if (edit.action === "comment-only") {
			const text = edit.reason?.trim() || edit.suggestedText;
			if (text) {
				addParagraphComment(handle, pEl, text, {
					author,
					dateIso,
					targetSpan: edit.targetSpan
				});
				commentsAdded++;
			}
			continue;
		}
		const mode = edit.action === "replace" || options.outputMode === "clean" ? "clean" : "track-changes";
		const res = applyParagraphTextEdit(handle, pEl, {
			targetSpan: edit.targetSpan,
			newText: edit.suggestedText,
			mode,
			author,
			dateIso,
			comment: edit.reason
		});
		if (res.changed) contentEditsApplied++;
		if (res.commentId !== void 0) commentsAdded++;
	}
	if (options.applyFormatFixes) {
		if (allowCat("page")) formatFixesApplied += fixPageSetup(handle, template);
		if (allowCat("page-number") && template.rules.autoInsertPageNumbers) formatFixesApplied += await ensureFooterPageNumber(handle, template);
		const toRemoveBlanks = [];
		let consecutiveBlanks = 0;
		for (let i = 0; i < initialParagraphs.length; i++) {
			const pEl = initialParagraphs[i];
			const role = roles[i] ?? "body";
			if (role === "blank") {
				consecutiveBlanks++;
				if (allowCat("spacing") && template.rules.removeExcessBlankParagraphs && consecutiveBlanks >= 2) {
					toRemoveBlanks.push(pEl);
					formatFixesApplied++;
				}
				continue;
			}
			consecutiveBlanks = 0;
			if (!(options.suggestions ?? []).some((s) => s.paragraphIndex === i && s.action !== "comment-only")) {
				const curText = extractParagraphText(pEl);
				let fixedText = curText;
				if (allowCat("spacing") && template.rules.cleanManualIndentSpaces) fixedText = fixedText.replace(/^[\u0020\u3000\t]+/, "");
				if (allowCat("punctuation") && template.rules.fixFullWidthPunctuation) fixedText = fixCjkPunctuation(fixedText);
				if (allowCat("heading") && template.category === "govdoc") {
					if (role === "heading2") fixedText = fixedText.replace(/^\(([一二三四五六七八九十百千]+)\)/, "（$1）");
					else if (role === "heading3") fixedText = fixedText.replace(/^(\d+)、/, "$1.");
					else if (role === "heading4") fixedText = fixedText.replace(/^\((\d+)\)/, "（$1）");
				}
				if (allowCat("salutation") && role === "salutation" && template.salutation.requireFullWidthColon) fixedText = fixedText.replace(/:$/, "：");
				if (allowCat("date") && role === "date" && template.rules.normalizeArabicDate) fixedText = convertChineseDateToArabic(fixedText);
				if (getHeadingRuleForRole(template, role)?.forbidTrailingPunctuation && (allowCat("title") || allowCat("heading"))) fixedText = fixedText.replace(/[。，、；：！？.,;:!?]+$/, "");
				if (fixedText !== curText) {
					const editRes = applyParagraphTextEdit(handle, pEl, {
						newText: fixedText,
						mode: options.outputMode,
						author,
						dateIso,
						comment: addFormatComments ? `按「${template.name}」规范修正标点/序号/空格格式` : void 0
					});
					if (editRes.changed) formatFixesApplied++;
					if (editRes.commentId !== void 0) commentsAdded++;
				}
			}
			const hRule = getHeadingRuleForRole(template, role);
			if (hRule && (role === "title" && allowCat("title") || role !== "title" && allowCat("heading"))) {
				applyParagraphFormatting(handle.documentXml, pEl, {
					zhFont: hRule.zhFont,
					enFont: hRule.enFont,
					fontSizePt: hRule.fontSizePt,
					bold: hRule.bold,
					align: hRule.align,
					firstLineChars: hRule.firstLineChars,
					lineRule: template.body.lineRule,
					lineValue: template.body.lineValue,
					spaceBeforePt: hRule.spaceBeforePt,
					spaceAfterPt: hRule.spaceAfterPt
				});
				formatFixesApplied++;
				if (addFormatComments && role === "title") {
					addParagraphComment(handle, pEl, `已按「${template.name}」规范主标题格式：${hRule.zhFont} ${hRule.fontSizePt}pt ${hRule.align === "center" ? "居中" : hRule.align}。`, {
						author,
						dateIso
					});
					commentsAdded++;
				}
			} else if (role === "salutation" && template.salutation.enabled && allowCat("salutation")) {
				applyParagraphFormatting(handle.documentXml, pEl, {
					zhFont: template.salutation.zhFont,
					enFont: template.body.enFont,
					fontSizePt: template.salutation.fontSizePt,
					bold: false,
					align: "left",
					firstLineChars: template.salutation.firstLineChars,
					lineRule: template.body.lineRule,
					lineValue: template.body.lineValue
				});
				formatFixesApplied++;
			} else if ((role === "date" || role === "signature") && (allowCat("date") || allowCat("body"))) {
				applyParagraphFormatting(handle.documentXml, pEl, {
					zhFont: template.body.zhFont,
					enFont: template.body.enFont,
					fontSizePt: template.body.fontSizePt,
					bold: false,
					align: "right",
					firstLineChars: 0,
					lineRule: template.body.lineRule,
					lineValue: template.body.lineValue
				});
				formatFixesApplied++;
			} else if ((role === "body" || role === "attachment") && allowCat("body")) {
				applyParagraphFormatting(handle.documentXml, pEl, {
					zhFont: template.body.zhFont,
					enFont: template.body.enFont,
					fontSizePt: template.body.fontSizePt,
					bold: false,
					align: template.body.align,
					firstLineChars: template.body.firstLineChars,
					lineRule: template.body.lineRule,
					lineValue: template.body.lineValue,
					spaceBeforePt: template.body.spaceBeforePt,
					spaceAfterPt: template.body.spaceAfterPt
				});
				formatFixesApplied++;
			}
		}
		const body = getBodyElement(handle.documentXml);
		for (const blankEl of toRemoveBlanks) if (blankEl.parentNode === body) body.removeChild(blankEl);
	}
	const outBytes = await saveDocx(handle);
	const inspectAfter = await inspectDocxHandle(await loadDocx(outBytes), options.outputFilePathForReport, template);
	return {
		buffer: outBytes,
		formatFixesApplied,
		contentEditsApplied,
		commentsAdded,
		inspectAfter
	};
}

//#endregion
//#region ../core/src/ai/engine.ts
function sanitizeJsonText(raw) {
	const fenceMatch = /```(?:json)?\s*([\s\S]*?)```/i.exec(raw);
	const unwrapped = fenceMatch ? fenceMatch[1].trim() : raw.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
	let out = "";
	let inString = false;
	let escaped = false;
	for (let i = 0; i < unwrapped.length; i++) {
		const ch = unwrapped[i];
		if (inString) if (escaped) {
			out += ch;
			escaped = false;
		} else if (ch === "\\") {
			out += ch;
			escaped = true;
		} else if (ch === "\"") {
			inString = false;
			out += ch;
		} else if (ch === "\n") out += "\\n";
		else if (ch === "\r") out += "\\r";
		else if (ch === "	") out += "\\t";
		else out += ch;
		else {
			if (ch === "\"") inString = true;
			out += ch;
		}
	}
	return out.replace(/,\s*([}\]])/g, "$1");
}
/**
* Unescape accidental double-escaped literal newline/tab sequences (e.g. "\\n", "\\r\\n", "\\t")
* that LLMs occasionally emit inside JSON string values, while preserving legitimate Windows
* paths like `C:\new_folder` or texts whose original already contained those literal sequences.
*/
function unescapeLiteralNewlines(text, preserveIfPresentIn) {
	if (!text || !text.includes("\\")) return text;
	const origHasCrLf = preserveIfPresentIn?.includes("\\r\\n") ?? false;
	const origHasLf = preserveIfPresentIn?.includes("\\n") ?? false;
	const origHasCr = preserveIfPresentIn?.includes("\\r") ?? false;
	const origHasTab = preserveIfPresentIn?.includes("\\t") ?? false;
	let out = text;
	if (!origHasCrLf) out = out.replace(/\\r\\n/g, "\n");
	if (!origHasLf) {
		out = out.replace(/(?:\\n){2,}/g, (m) => "\n".repeat(m.length / 2));
		out = out.replace(/\\n/g, (m, offset, str) => {
			const prev = offset > 0 ? str[offset - 1] : "";
			const next = str[offset + 2] ?? "";
			if (/[A-Za-z0-9_:\\]/.test(prev) && /[a-z_]/.test(next)) return m;
			return "\n";
		});
	}
	if (!origHasCr) out = out.replace(/\\r/g, (m, offset, str) => {
		const prev = offset > 0 ? str[offset - 1] : "";
		const next = str[offset + 2] ?? "";
		if (/[A-Za-z0-9_:\\]/.test(prev) && /[a-z_]/.test(next)) return m;
		return "\n";
	});
	if (!origHasTab) out = out.replace(/\\t/g, (m, offset, str) => {
		const prev = offset > 0 ? str[offset - 1] : "";
		const next = str[offset + 2] ?? "";
		if (/[A-Za-z0-9_:\\]/.test(prev) && /[a-z_]/.test(next)) return m;
		return "	";
	});
	return out;
}
function extractJsonObject(raw) {
	const sanitized = sanitizeJsonText(raw);
	const firstBrace = sanitized.indexOf("{");
	const lastBrace = sanitized.lastIndexOf("}");
	const slice = firstBrace >= 0 && lastBrace > firstBrace ? sanitized.slice(firstBrace, lastBrace + 1) : firstBrace >= 0 ? sanitized.slice(firstBrace) : sanitized;
	return JSON.parse(slice);
}
/**
* Tolerantly parse `{ "suggestions": [...] }` even when the LLM output is truncated
* mid-array or has a malformed tail element. Recovers every complete object in the array.
*/
function extractSuggestionsTolerant(raw) {
	try {
		const parsed = extractJsonObject(raw);
		if (Array.isArray(parsed.suggestions)) return parsed.suggestions;
	} catch {}
	const sanitized = sanitizeJsonText(raw);
	const arrStart = sanitized.indexOf("[");
	if (arrStart < 0) return [];
	const items = [];
	let depth = 0;
	let inString = false;
	let escaped = false;
	let objStart = -1;
	for (let i = arrStart + 1; i < sanitized.length; i++) {
		const ch = sanitized[i];
		if (inString) {
			if (escaped) escaped = false;
			else if (ch === "\\") escaped = true;
			else if (ch === "\"") inString = false;
			continue;
		}
		if (ch === "\"") inString = true;
		else if (ch === "{") {
			if (depth === 0) objStart = i;
			depth++;
		} else if (ch === "}") {
			depth--;
			if (depth === 0 && objStart >= 0) {
				const candidate = sanitized.slice(objStart, i + 1).replace(/,\s*([}\]])/g, "$1");
				try {
					const obj = JSON.parse(candidate);
					if (obj && typeof obj === "object" && (typeof obj.paragraphIndex === "number" || typeof obj.paragraphId === "string")) items.push(obj);
				} catch {}
				objStart = -1;
			}
		} else if (ch === "]" && depth === 0) break;
	}
	return items;
}
function styleGuideForTemplate(template) {
	if (template.category === "govdoc") return "党政机关公文规范（GB/T 9704）：语体庄重准确、简明扼要、逻辑严密，杜绝口语化与模糊表述，规范使用公文专用词、序数与全角中文标点。";
	if (template.category === "academic") return "学术论文规范：表达客观严谨、术语准确、论证清晰、杜绝主观臆断与口语表达。";
	return "现代专业文档规范：条理清晰、重点突出、表达精炼准确、无错别字与语病。";
}
const IGNORABLE_MATCH_CHAR_RE = /[\s\x00-\x1f\u200b-\u200d\ufeff\u00a0]/;
function compactWithIndexMap(text) {
	let compact = "";
	const indexMap = [];
	for (let i = 0; i < text.length; i++) {
		const ch = text[i];
		if (!IGNORABLE_MATCH_CHAR_RE.test(ch)) {
			compact += ch;
			indexMap.push(i);
		}
	}
	return {
		compact,
		indexMap
	};
}
function computeOverlapScore(needleCompact, haystackCompact) {
	if (!needleCompact || !haystackCompact) return 0;
	if (haystackCompact.includes(needleCompact) || needleCompact.includes(haystackCompact)) return 1;
	if (needleCompact.length >= 2 && haystackCompact.length >= 2) {
		const hayBigrams = /* @__PURE__ */ new Map();
		for (let i = 0; i < haystackCompact.length - 1; i++) {
			const bg = haystackCompact.slice(i, i + 2);
			hayBigrams.set(bg, (hayBigrams.get(bg) ?? 0) + 1);
		}
		let matched = 0;
		const total = needleCompact.length - 1;
		for (let i = 0; i < total; i++) {
			const bg = needleCompact.slice(i, i + 2);
			const count = hayBigrams.get(bg) ?? 0;
			if (count > 0) {
				matched++;
				hayBigrams.set(bg, count - 1);
			}
		}
		return matched / total;
	}
	let matchedChars = 0;
	for (const ch of needleCompact) if (haystackCompact.includes(ch)) matchedChars++;
	return matchedChars / needleCompact.length;
}
function makeSingleLocated(p, matchedSpan) {
	return {
		paragraphIndex: p.index,
		endParagraphIndex: p.index,
		paragraphMatches: [{
			paragraphIndex: p.index,
			matchedSpan,
			originalParagraph: p.text
		}],
		matchedSpan,
		originalParagraph: p.text
	};
}
function locateSelectionParagraph(paragraphs, selectedText, hintParagraphIndex, contextBefore, contextAfter, options) {
	const needle = selectedText.replace(/\r\n/g, "\n").replace(/[\r\x0b]/g, "\n").replace(/[\x00-\x08\x0c\x0e-\x1f\u200b-\u200d\ufeff]/g, "").trim();
	if (!needle) throw new Error("划选内容不能为空");
	const rawTrimmed = selectedText.trim();
	if (hintParagraphIndex !== void 0) {
		const hinted = paragraphs[hintParagraphIndex];
		if (hinted) {
			if (hinted.text.includes(rawTrimmed)) return makeSingleLocated(hinted, rawTrimmed);
			if (hinted.text.includes(needle)) return makeSingleLocated(hinted, needle);
		}
	}
	const candidates = paragraphs.filter((p) => p.text.includes(rawTrimmed) || p.text.includes(needle));
	if (candidates.length === 1) {
		const p = candidates[0];
		return makeSingleLocated(p, p.text.includes(rawTrimmed) ? rawTrimmed : needle);
	}
	if (candidates.length > 1) {
		const beforeHint = (contextBefore ?? "").trim().slice(-16);
		const afterHint = (contextAfter ?? "").trim().slice(0, 16);
		let best = candidates[0];
		let bestScore = -Infinity;
		for (const c of candidates) {
			let score = 0;
			if (beforeHint && c.text.includes(beforeHint)) score += 2;
			if (afterHint && c.text.includes(afterHint)) score += 2;
			if (hintParagraphIndex !== void 0) score -= Math.abs(c.index - hintParagraphIndex) * .01;
			if (score > bestScore) {
				bestScore = score;
				best = c;
			}
		}
		const span = best.text.includes(rawTrimmed) ? rawTrimmed : needle;
		return makeSingleLocated(best, span);
	}
	const { compact: compactNeedle } = compactWithIndexMap(needle);
	if (compactNeedle.length > 0) {
		const singleCompactMatches = [];
		for (const p of paragraphs) {
			const { compact: compactPara, indexMap } = compactWithIndexMap(p.text);
			const idx = compactPara.indexOf(compactNeedle);
			if (idx >= 0) {
				const start = indexMap[idx];
				const end = indexMap[idx + compactNeedle.length - 1] + 1;
				singleCompactMatches.push({
					para: p,
					start,
					end
				});
			}
		}
		if (singleCompactMatches.length > 0) {
			let best = singleCompactMatches[0];
			if (singleCompactMatches.length > 1 && hintParagraphIndex !== void 0) best = singleCompactMatches.reduce((acc, cur) => Math.abs(cur.para.index - hintParagraphIndex) < Math.abs(acc.para.index - hintParagraphIndex) ? cur : acc);
			return makeSingleLocated(best.para, best.para.text.slice(best.start, best.end));
		}
		const docCompactParts = [];
		const docParaPos = [];
		const docCharPos = [];
		for (let pi = 0; pi < paragraphs.length; pi++) {
			const p = paragraphs[pi];
			const { compact, indexMap } = compactWithIndexMap(p.text);
			if (!compact) continue;
			docCompactParts.push(compact);
			for (let ci = 0; ci < compact.length; ci++) {
				docParaPos.push(pi);
				docCharPos.push(indexMap[ci]);
			}
		}
		const docCompact = docCompactParts.join("");
		const multiHits = [];
		let searchFrom = 0;
		while (searchFrom <= docCompact.length - compactNeedle.length) {
			const hit = docCompact.indexOf(compactNeedle, searchFrom);
			if (hit < 0) break;
			const endOffset = hit + compactNeedle.length - 1;
			multiHits.push({
				startOffset: hit,
				endOffset,
				firstPi: docParaPos[hit],
				lastPi: docParaPos[endOffset]
			});
			searchFrom = hit + 1;
			if (multiHits.length >= 20) break;
		}
		if (multiHits.length > 0) {
			const beforeHint = (contextBefore ?? "").trim().slice(-16);
			const afterHint = (contextAfter ?? "").trim().slice(0, 16);
			let bestHit = multiHits[0];
			let bestScore = -Infinity;
			for (const h of multiHits) {
				let score = 0;
				const firstPara = paragraphs[h.firstPi];
				const lastPara = paragraphs[h.lastPi];
				const prevParaText = paragraphs[h.firstPi - 1]?.text ?? "";
				const nextParaText = paragraphs[h.lastPi + 1]?.text ?? "";
				if (beforeHint && (firstPara.text.includes(beforeHint) || prevParaText.includes(beforeHint))) score += 2;
				if (afterHint && (lastPara.text.includes(afterHint) || nextParaText.includes(afterHint))) score += 2;
				if (hintParagraphIndex !== void 0) {
					if (firstPara.index === hintParagraphIndex) score += 3;
					score -= Math.abs(firstPara.index - hintParagraphIndex) * .01;
				}
				if (options?.endParagraphIndex !== void 0 && lastPara.index === options.endParagraphIndex) score += 2;
				if (score > bestScore) {
					bestScore = score;
					bestHit = h;
				}
			}
			const matches = [];
			for (let pi = bestHit.firstPi; pi <= bestHit.lastPi; pi++) {
				const p = paragraphs[pi];
				if (!p.text.trim() && pi !== bestHit.firstPi && pi !== bestHit.lastPi) continue;
				const sliceStart = pi === bestHit.firstPi ? docCharPos[bestHit.startOffset] : 0;
				const sliceEnd = pi === bestHit.lastPi ? docCharPos[bestHit.endOffset] + 1 : p.text.length;
				const span = p.text.slice(sliceStart, sliceEnd);
				if (!span.trim() && pi !== bestHit.firstPi && pi !== bestHit.lastPi) continue;
				matches.push({
					paragraphIndex: p.index,
					matchedSpan: span,
					originalParagraph: p.text
				});
			}
			if (matches.length > 0) return {
				paragraphIndex: matches[0].paragraphIndex,
				endParagraphIndex: matches[matches.length - 1].paragraphIndex,
				paragraphMatches: matches,
				matchedSpan: matches.map((m) => m.matchedSpan).join("\n"),
				originalParagraph: matches.map((m) => m.originalParagraph).join("\n")
			};
		}
		const hintedIndices = [];
		if (options?.selectedParagraphs && options.selectedParagraphs.length > 0) {
			for (const sp of options.selectedParagraphs) if (sp.index >= 0 && sp.index < paragraphs.length) hintedIndices.push(sp.index);
		} else if (hintParagraphIndex !== void 0 && hintParagraphIndex >= 0 && hintParagraphIndex < paragraphs.length) {
			const endIdx = Math.max(hintParagraphIndex, Math.min(paragraphs.length - 1, options?.endParagraphIndex ?? hintParagraphIndex));
			for (let i = hintParagraphIndex; i <= endIdx; i++) hintedIndices.push(i);
		}
		if (hintedIndices.length > 0) {
			const hintedParas = Array.from(new Set(hintedIndices)).sort((a, b) => a - b).map((i) => paragraphs[i]).filter((p) => p.text.trim().length > 0);
			if (hintedParas.length > 0) {
				if (computeOverlapScore(compactNeedle, hintedParas.map((p) => compactWithIndexMap(p.text).compact).join("")) >= .45) {
					const matches = hintedParas.map((p) => ({
						paragraphIndex: p.index,
						matchedSpan: p.text,
						originalParagraph: p.text
					}));
					return {
						paragraphIndex: matches[0].paragraphIndex,
						endParagraphIndex: matches[matches.length - 1].paragraphIndex,
						paragraphMatches: matches,
						matchedSpan: matches.map((m) => m.matchedSpan).join("\n"),
						originalParagraph: matches.map((m) => m.originalParagraph).join("\n")
					};
				}
			}
		}
	}
	throw new Error("未能在文档正文段落中精确定位到划选文本，请重新划选正文片段后重试");
}
async function runSelectionAiWithInvoker(invokeLlm, params) {
	const located = locateSelectionParagraph(params.paragraphs, params.selectedText, params.paragraphIndex, params.contextBefore, params.contextAfter, {
		endParagraphIndex: params.endParagraphIndex,
		selectedParagraphs: params.selectedParagraphs
	});
	const isMultiParagraph = located.paragraphMatches.length > 1;
	const prevPara = params.paragraphs[located.paragraphIndex - 1]?.text ?? "";
	const nextPara = params.paragraphs[located.endParagraphIndex + 1]?.text ?? "";
	const extraDir = params.customInstruction?.trim();
	const modeDirective = {
		polish: "任务：对划选片段进行高质量润色改写。保持原意不变，去除口语化与冗余，使其高度符合目标文档语体与庄重流畅度。",
		rewrite: [
			"任务：以划选片段为内容参考与核心意图，充分发挥中文写作与公文/专业文本重构能力进行深度重写。打破原句式与语序束缚，全面升级逻辑结构、句式节奏与专业表现力（区别于轻量润色）。",
			"事实护栏：合理优化论述层次与过渡衔接，但严禁虚构具体数字、日期、人名、单位名或政策文号；若行文确需补填具体事实数据，必须用【待补充】明确标注。",
			extraDir ? `重写附加方向与风格要求：${extraDir}` : ""
		].filter(Boolean).join("\n"),
		expand: [
			"任务：以划选片段为纲领与参考，充分发挥 AI 文本展开能力，围绕主题进行实质性丰富与扩写。合理补充业务举措、论述层次、阐释细节、背景衔接与逻辑过渡，显著提升内容厚度与完整度。",
			"事实护栏：严禁虚构具体统计数字、真实日期、具体人名/机构名或政策文号；展开处若需要具体指标、时间节点或案例数据，统一用【待补充】占位标注，便于作者后续快速填入。",
			extraDir ? `扩写篇幅与重点方向要求：${extraDir}` : "扩写幅度：默认在原片段基础上适度丰富扩写至约 1.5–2 倍篇幅，保持语体与前后文自然衔接。"
		].filter(Boolean).join("\n"),
		verify: "任务：对划选片段进行严谨核实与风险排查。重点核查：前后文逻辑一致性、时间/数字/称谓/公文要素是否准确、政策法规/术语表述是否存在歧义或存疑处。绝不编造事实；若需人工确认请明确列出核查要点。仅在发现明确错误时给出改写建议，否则 suggestedText 保持与原文一致。",
		proofread: "任务：对划选片段进行逐字精校。排查错别字、形近字、多字漏字、标点错误、语法病句与词语搭配不当，给出最小必要修正。",
		typo: "任务：严格进行基础错别字与语法错误核查。只查找并修正：错别字、形近字/同音字误用、多字漏字、语病（主谓/动宾搭配不当、成分残缺、语序颠倒、否定失当、指代不明）及标点硬错。严禁进行文风润色、同义词替换或非必要改写；若无明确基础错误，suggestedText 必须与原文完全一致。",
		custom: `任务：严格按照用户自定义指令修改或审查划选片段。用户指令：${extraDir || "优化表达"}`
	};
	const systemLines = [
		"你是资深中文公文与专业文档审校专家。",
		`当前文档模板规范：${styleGuideForTemplate(params.template)}`,
		modeDirective[params.mode]
	];
	if (isMultiParagraph) systemLines.push(`注意：用户划选内容横跨 ${located.paragraphMatches.length} 个段落，请在 JSON 字符串值 suggestedText 中使用标准 JSON 换行转义分隔各段，严格保持恰好 ${located.paragraphMatches.length} 段（不要合并成一段，也不要输出可见字符 "\\\\n"）。`);
	systemLines.push("必须只返回一个合法 JSON 对象，不要包含额外解释或 Markdown 围栏。中文引号请使用全角“”，避免在字符串值内使用未转义的英文双引号。字段如下：", "{\"suggestedText\": \"仅针对划选片段的修改后文本（如无需修改则原样返回）\", \"reason\": \"一句话总结修改理由或核实结论（适合直接写入 Word 批注）\", \"findings\": [\"逐条列出发现的问题或核实要点，无则空数组\"]}");
	const system = systemLines.join("\n");
	const spanHeader = isMultiParagraph ? `【当前完整段落（第 ${located.paragraphIndex + 1}–${located.endParagraphIndex + 1} 段，共 ${located.paragraphMatches.length} 段）】` : `【当前完整段落（第 ${located.paragraphIndex + 1} 段）】`;
	const res = await invokeLlm({
		system,
		user: [
			`【上一段参考】${prevPara || "（无）"}`,
			`${spanHeader}\n${located.originalParagraph}`,
			`【下一段参考】${nextPara || "（无）"}`,
			`【用户划选的目标片段】\n${located.matchedSpan}`
		].join("\n\n"),
		maxTokens: params.mode === "expand" ? Math.min(4096, Math.max(2400, located.matchedSpan.length * 4)) : params.mode === "rewrite" || isMultiParagraph ? Math.min(4096, Math.max(2e3, located.matchedSpan.length * 3)) : 1600,
		signal: params.signal
	});
	let parsed;
	try {
		parsed = extractJsonObject(res.text);
	} catch {
		parsed = {
			suggestedText: params.mode === "verify" ? located.matchedSpan : res.text.trim(),
			reason: params.mode === "verify" ? res.text.trim().slice(0, 300) : "已完成 AI 审校分析",
			findings: params.mode === "verify" ? [res.text.trim()] : []
		};
	}
	const suggestedText = typeof parsed.suggestedText === "string" && parsed.suggestedText.trim() !== "" ? unescapeLiteralNewlines(parsed.suggestedText, located.matchedSpan) : located.matchedSpan;
	const reason = typeof parsed.reason === "string" && parsed.reason.trim() !== "" ? unescapeLiteralNewlines(parsed.reason.trim()) : "已完成 AI 审校分析";
	const findings = Array.isArray(parsed.findings) ? parsed.findings.filter((x) => typeof x === "string" && x.trim() !== "").map((f) => unescapeLiteralNewlines(f)) : [];
	return {
		mode: params.mode,
		paragraphIndex: located.paragraphIndex,
		endParagraphIndex: located.endParagraphIndex,
		paragraphMatches: located.paragraphMatches,
		matchedSpan: located.matchedSpan,
		originalParagraph: located.originalParagraph,
		suggestedText,
		reason,
		findings,
		provider: res.provider,
		model: res.model
	};
}
function splitParagraphBatches(paragraphs, maxPerBatch = 15, maxCharsPerBatch = 3500) {
	const batches = [];
	let current = [];
	let currentChars = 0;
	for (const p of paragraphs) {
		const len = p.text.length + 24;
		if (current.length > 0 && (current.length >= maxPerBatch || currentChars + len > maxCharsPerBatch)) {
			batches.push(current);
			current = [];
			currentChars = 0;
		}
		current.push(p);
		currentChars += len;
	}
	if (current.length > 0) batches.push(current);
	return batches;
}
function normalizeForAlignment(s) {
	return s.replace(/[\s，。、；：！？（）()“”"‘’'【】[\]《》〈〉—–\-_·•.,;:!?/\\]+/g, "").toLowerCase();
}
function buildBigramMultiset(norm) {
	const map = /* @__PURE__ */ new Map();
	for (let i = 0; i < norm.length - 1; i++) {
		const bg = norm.slice(i, i + 2);
		map.set(bg, (map.get(bg) ?? 0) + 1);
	}
	return map;
}
function bigramDice(aNorm, bNorm) {
	if (aNorm.length < 2 || bNorm.length < 2) {
		if (!aNorm || !bNorm) return 0;
		return aNorm === bNorm ? 1 : 0;
	}
	const aMap = buildBigramMultiset(aNorm);
	const bMap = buildBigramMultiset(bNorm);
	let shared = 0;
	for (const [bg, cnt] of aMap) {
		const bCnt = bMap.get(bg);
		if (bCnt) shared += Math.min(cnt, bCnt);
	}
	return 2 * shared / (aNorm.length - 1 + (bNorm.length - 1));
}
function bigramRecall(sourceNorm, probeNorm) {
	if (probeNorm.length < 2) return probeNorm && sourceNorm.includes(probeNorm) ? 1 : 0;
	if (sourceNorm.includes(probeNorm)) return 1;
	const sMap = buildBigramMultiset(sourceNorm);
	const pMap = buildBigramMultiset(probeNorm);
	let shared = 0;
	for (const [bg, cnt] of pMap) {
		const sCnt = sMap.get(bg);
		if (sCnt) shared += Math.min(cnt, sCnt);
	}
	return shared / (probeNorm.length - 1);
}
function extractQuotedSnippets(texts) {
	const out = [];
	const re = /[“"「『《]([^”"」』》]{2,36})[”"」』》]/g;
	for (const t of texts) {
		re.lastIndex = 0;
		let m;
		while ((m = re.exec(t)) !== null) {
			const norm = normalizeForAlignment(m[1] ?? "");
			if (norm.length >= 2) out.push(norm);
		}
	}
	return out;
}
function computeParagraphAlignmentScore(paraText, item) {
	const srcNorm = normalizeForAlignment(paraText);
	if (!srcNorm) return 0;
	let bestSignal = 0;
	if (typeof item.originalExcerpt === "string" && item.originalExcerpt.trim()) {
		const excNorm = normalizeForAlignment(item.originalExcerpt);
		if (excNorm.length >= 3) bestSignal = Math.max(bestSignal, bigramRecall(srcNorm, excNorm));
	}
	if (typeof item.suggestedText === "string" && item.suggestedText.trim()) {
		const sugNorm = normalizeForAlignment(item.suggestedText);
		if (sugNorm.length >= 4) bestSignal = Math.max(bestSignal, bigramDice(srcNorm, sugNorm));
	}
	const notes = [];
	if (typeof item.reason === "string") notes.push(item.reason);
	if (Array.isArray(item.findings)) {
		for (const f of item.findings) if (typeof f === "string") notes.push(f);
	}
	const quotes = extractQuotedSnippets(notes);
	if (quotes.length > 0) {
		let matched = 0;
		for (const q of quotes) if (srcNorm.includes(q)) matched++;
		const quoteRatio = matched / quotes.length;
		if (matched > 0) bestSignal = Math.max(bestSignal, .45 + .5 * quoteRatio);
	}
	return bestSignal;
}
function resolveItemParagraphInBatch(batch, item) {
	if (batch.length === 0) return null;
	const byPid = /* @__PURE__ */ new Map();
	const byRealIndex = /* @__PURE__ */ new Map();
	batch.forEach((p, idx) => {
		byPid.set(`P${idx + 1}`, p);
		byRealIndex.set(p.index, p);
	});
	let initial;
	if (typeof item.paragraphId === "string") {
		const cleaned = item.paragraphId.trim().replace(/^[\[\s]+|[\]\s]+$/g, "").toUpperCase();
		const pMatch = /^P(\d+)$/.exec(cleaned);
		if (pMatch) initial = byPid.get(`P${Number(pMatch[1])}`);
		else {
			const nMatch = /^#?(\d+)$/.exec(cleaned);
			if (nMatch) {
				const n = Number(nMatch[1]);
				initial = byRealIndex.get(n) ?? (n >= 1 && n <= batch.length ? batch[n - 1] : void 0);
			}
		}
	}
	if (!initial && typeof item.paragraphIndex === "number" && Number.isInteger(item.paragraphIndex)) initial = byRealIndex.get(item.paragraphIndex) ?? (item.paragraphIndex >= 0 && item.paragraphIndex < batch.length ? batch[item.paragraphIndex] : void 0);
	if (batch.length === 1) {
		const only = batch[0];
		const score = computeParagraphAlignmentScore(only.text, item);
		if (initial || score >= .35) return {
			para: only,
			score
		};
		return null;
	}
	let bestPara = batch[0];
	let bestScore = -1;
	for (const p of batch) {
		const s = computeParagraphAlignmentScore(p.text, item);
		if (s > bestScore) {
			bestScore = s;
			bestPara = p;
		}
	}
	if (initial) {
		const initialScore = computeParagraphAlignmentScore(initial.text, item);
		if (bestPara.index !== initial.index && bestScore >= .35 && bestScore >= initialScore + .22) return {
			para: bestPara,
			score: bestScore
		};
		if ((typeof item.suggestedText === "string" ? normalizeForAlignment(item.suggestedText).length : 0) >= 20 && initialScore < .12 && bestScore < .25) return null;
		return {
			para: initial,
			score: initialScore
		};
	}
	if (bestScore >= .45) return {
		para: bestPara,
		score: bestScore
	};
	return null;
}
async function runDocumentAiOptimizeWithInvoker(invokeLlm, params) {
	const targets = params.paragraphs.filter((p) => p.role !== "blank" && p.role !== "date" && p.role !== "signature" && p.text.trim().length >= 4);
	if (targets.length === 0) throw new Error("文档中没有可供 AI 优化的正文段落");
	const modeDesc = {
		polish: "公文语体润色：去口语化、增强庄重感与条理性、精炼标题与表述。",
		rewrite: `深度重写：以原文为参考重构句式、逻辑结构与专业表现力，不虚构具体数字/日期/人名/文号（需填处标【待补充】）。${params.customInstruction?.trim() ? `附加方向：${params.customInstruction.trim()}` : ""}`,
		expand: `丰富扩写：以原文为纲领合理展开业务举措、论述层次与细节衔接，不虚构具体数字/日期/人名/文号（需填处标【待补充】）。${params.customInstruction?.trim() ? `附加方向：${params.customInstruction.trim()}` : ""}`,
		verify: "逻辑与规范核实：检查前后矛盾、要素缺失、称谓与数据疑点，输出需核实意见（无需改原文时标 commentOnly: true）。",
		proofread: "全文校稿：排查错别字、错词、标点、病句与重复表达。",
		typo: "严格基础纠错（仅查错别字、形近/同音字、多字漏字、病句语法错误、标点硬错）：绝对禁止润色文风或改写无错误的正常句子！仅返回确实存在基础硬伤的段落，并按最小范围给出修正，且在每条中标注 issueCategory（取值限定为 \"typo\" | \"grammar\" | \"punctuation\" | \"duplication\"）。",
		custom: `按用户要求优化：${params.customInstruction?.trim() || "全面优化"}`
	};
	const system = [
		"你是资深中文党政公文与文档审校专家。",
		`模板规范：${styleGuideForTemplate(params.template)}`,
		`优化模式：${modeDesc[params.mode]}`,
		"仅返回有实质改进或风险提示的段落（表现良好的段落请跳过）。",
		"【严格对齐要求】每一段都以 [P1]、[P2]... 标号开头：paragraphId 必须严格照抄该段方括号内的标号（如 \"P2\"），严禁自行顺延编号或跨段张冠李戴；originalExcerpt 必须原样抄录该段原文开头约 10 个字用于校验。",
		"必须只返回一个合法 JSON 对象，不要输出 Markdown 代码块或其他说明；字符串内引号统一使用中文全角“”，不要使用未转义的英文双引号或真实换行：",
		params.mode === "typo" ? "{\"suggestions\": [{\"paragraphId\": \"P1\", \"originalExcerpt\": \"原文开头约10字\", \"issueCategory\": \"typo\", \"suggestedText\": \"仅修正错别字或病句后的整段文本\", \"reason\": \"指出具体错字/病句位置及修正依据\", \"findings\": [\"错别字：原词 → 正确词\"], \"commentOnly\": false}]}" : "{\"suggestions\": [{\"paragraphId\": \"P1\", \"originalExcerpt\": \"原文开头约10字\", \"suggestedText\": \"修改后的整段文本（若仅提核实批注则与原文保持一致）\", \"reason\": \"简明修改或核实说明\", \"findings\": [\"要点1\"], \"commentOnly\": false}]}"
	].join("\n");
	const batches = splitParagraphBatches(targets, 15, 3500);
	const batchOutputs = new Array(batches.length);
	let lastProvider = "";
	let lastModel = "";
	let completedBatches = 0;
	params.onProgress?.(0, batches.length);
	const concurrency = Math.min(Math.max(1, params.concurrency ?? 3), batches.length);
	let cursor = 0;
	const runWorker = async () => {
		while (true) {
			const idx = cursor++;
			if (idx >= batches.length) break;
			if (params.signal?.aborted) throw new Error("已取消全篇 AI 审阅");
			const batch = batches[idx];
			const prevContext = idx > 0 ? batches[idx - 1][batches[idx - 1].length - 1] : void 0;
			const res = await invokeLlm({
				system,
				user: (prevContext ? `（文档第 ${idx + 1}/${batches.length} 批；紧接上文参考，勿对上文生成建议：${prevContext.text.slice(0, 60)}）\n` : `（文档第 ${idx + 1}/${batches.length} 批）\n`) + batch.map((p, localIdx) => `[P${localIdx + 1}][${p.role}] ${p.text}`).join("\n"),
				maxTokens: 4096,
				signal: params.signal
			});
			if (res.provider) lastProvider = res.provider;
			if (res.model) lastModel = res.model;
			batchOutputs[idx] = extractSuggestionsTolerant(res.text);
			completedBatches++;
			params.onProgress?.(completedBatches, batches.length);
		}
	};
	await Promise.all(Array.from({ length: concurrency }, () => runWorker()));
	const suggestions = [];
	const bestByParaIndex = /* @__PURE__ */ new Map();
	let seq = 1;
	for (let bIdx = 0; bIdx < batches.length; bIdx++) {
		const batch = batches[bIdx];
		const rawItems = batchOutputs[bIdx] ?? [];
		for (const item of rawItems) {
			const resolved = resolveItemParagraphInBatch(batch, item);
			if (!resolved) continue;
			const { para, score } = resolved;
			const suggestedText = typeof item.suggestedText === "string" && item.suggestedText.trim() !== "" ? unescapeLiteralNewlines(item.suggestedText, para.text) : para.text;
			const commentOnly = item.commentOnly === true || suggestedText === para.text;
			const reason = typeof item.reason === "string" && item.reason.trim() !== "" ? unescapeLiteralNewlines(item.reason.trim()) : "AI 优化建议";
			const findings = Array.isArray(item.findings) ? item.findings.filter((x) => typeof x === "string" && x.trim() !== "").map((f) => unescapeLiteralNewlines(f)) : void 0;
			const rawCat = typeof item.issueCategory === "string" ? item.issueCategory.trim() : "";
			const issueCategory = rawCat === "typo" || rawCat === "grammar" || rawCat === "punctuation" || rawCat === "duplication" ? rawCat : params.mode === "typo" ? "typo" : void 0;
			const suggestion = {
				id: `sug-${seq++}`,
				paragraphIndex: para.index,
				originalText: para.text,
				suggestedText: commentOnly ? para.text : suggestedText,
				mode: params.mode,
				issueCategory,
				reason,
				findings,
				commentOnly
			};
			const prev = bestByParaIndex.get(para.index);
			if (!prev || score > prev.score) bestByParaIndex.set(para.index, {
				suggestion,
				score
			});
		}
	}
	for (const entry of [...bestByParaIndex.values()].sort((a, b) => a.suggestion.paragraphIndex - b.suggestion.paragraphIndex)) suggestions.push(entry.suggestion);
	return {
		suggestions,
		provider: lastProvider,
		model: lastModel,
		analyzedParagraphs: targets.length,
		batchCount: batches.length
	};
}

//#endregion
//#region ../core/src/templates/registry.ts
var TemplateRegistry = class {
	adapter;
	cache;
	constructor(adapter) {
		this.adapter = adapter;
	}
	invalidateCache() {
		this.cache = void 0;
	}
	async loadRaw() {
		if (this.cache) return this.cache;
		const parsed = await this.adapter.load();
		this.cache = {
			activeTemplateId: typeof parsed?.activeTemplateId === "string" && parsed.activeTemplateId ? parsed.activeTemplateId : "gbt9704",
			templates: parsed?.templates && typeof parsed.templates === "object" ? { ...parsed.templates } : {}
		};
		return this.cache;
	}
	async persist() {
		if (!this.cache) return;
		await this.adapter.save(this.cache);
	}
	async list() {
		const data = await this.loadRaw();
		const merged = [];
		const seen = /* @__PURE__ */ new Set();
		for (const builtin of BUILTIN_TEMPLATES) {
			const override = data.templates[builtin.id];
			merged.push(cloneTemplate(override ? {
				...builtin,
				...override,
				id: builtin.id,
				builtin: true
			} : builtin));
			seen.add(builtin.id);
		}
		for (const [id, tpl] of Object.entries(data.templates)) {
			if (seen.has(id)) continue;
			merged.push(cloneTemplate({
				...tpl,
				id,
				builtin: false
			}));
		}
		return {
			activeTemplateId: merged.some((t) => t.id === data.activeTemplateId) ? data.activeTemplateId : "gbt9704",
			templates: merged
		};
	}
	async get(id) {
		const { activeTemplateId, templates } = await this.list();
		const targetId = id && id.trim() !== "" ? id.trim() : activeTemplateId;
		return cloneTemplate(templates.find((t) => t.id === targetId) ?? templates[0]);
	}
	async save(template) {
		const data = await this.loadRaw();
		const isBuiltin = BUILTIN_TEMPLATES.some((b) => b.id === template.id);
		const cleanId = template.id && template.id.trim() !== "" ? template.id.trim() : `custom-${Date.now()}`;
		const normalized = cloneTemplate({
			...template,
			id: cleanId,
			builtin: isBuiltin
		});
		data.templates[cleanId] = normalized;
		await this.persist();
		return cloneTemplate(normalized);
	}
	async resetBuiltin(id) {
		const builtin = BUILTIN_TEMPLATES.find((b) => b.id === id);
		if (!builtin) throw new Error(`模板「${id}」不是内置模板，无法重置`);
		const data = await this.loadRaw();
		delete data.templates[id];
		await this.persist();
		return cloneTemplate(builtin);
	}
	async remove(id) {
		if (BUILTIN_TEMPLATES.some((b) => b.id === id)) throw new Error("内置模板不可删除，可使用「重置为默认」恢复初始参数");
		const data = await this.loadRaw();
		delete data.templates[id];
		if (data.activeTemplateId === id) data.activeTemplateId = "gbt9704";
		await this.persist();
	}
	async setActive(id) {
		const data = await this.loadRaw();
		data.activeTemplateId = id;
		await this.persist();
		return id;
	}
};

//#endregion
//#region src/host/ai-optimizer.ts
function firstString(...values) {
	for (const v of values) if (typeof v === "string" && v.trim() !== "") return v.trim();
	return "";
}
function resolveConversationModelRoute(ctx, sessionId) {
	const opts = ctx.get("agents")?.get(sessionId)?.options;
	if (opts && typeof opts.provider === "string" && opts.provider && typeof opts.model === "string" && opts.model) return {
		provider: opts.provider,
		model: opts.model
	};
	const events = ctx.sessions.get(sessionId)?.snapshotEvents();
	if (events) for (let i = events.length - 1; i >= 0; i--) {
		const ev = events[i];
		if (!ev || ev.type !== "request/header" || !ev.data) continue;
		const provider = firstString(ev.data.provider);
		const model = firstString(ev.data.model);
		if (provider && model) return {
			provider,
			model
		};
	}
	const sel = ctx.get("agentDefaultModel")?.currentSelection();
	if (sel && typeof sel === "object") {
		const rec = sel;
		const provider = firstString(rec.provider);
		const model = firstString(rec.model);
		if (provider && model) return {
			provider,
			model
		};
	}
}
const REASONING_ORDER = [
	"off",
	"minimal",
	"low",
	"medium",
	"high",
	"xhigh",
	"max"
];
async function resolveLowestEffort(llm, route) {
	if (typeof llm.resolveModelInfo !== "function") return void 0;
	try {
		const efforts = (await llm.resolveModelInfo(route.provider, route.model))?.reasoning?.efforts;
		if (!Array.isArray(efforts) || efforts.length === 0) return void 0;
		let best;
		let bestRank = Number.POSITIVE_INFINITY;
		for (const item of efforts) {
			const id = typeof item?.id === "string" ? item.id : "";
			if (!id) continue;
			const rank = REASONING_ORDER.indexOf(id);
			if (rank >= 0 && rank < bestRank) {
				best = id;
				bestRank = rank;
			}
		}
		return best ?? (typeof efforts[0]?.id === "string" ? efforts[0].id : void 0);
	} catch {
		return;
	}
}
function extractTextFromChunk(chunk) {
	if (!chunk || typeof chunk !== "object") return "";
	const rec = chunk;
	if (rec.type === "text_delta" && typeof rec.delta === "string") return rec.delta;
	if (rec.type === "content_block_delta") {
		const delta = rec.delta;
		if (delta && delta.type === "text_delta" && typeof delta.text === "string") return delta.text;
		if (delta && typeof delta.delta === "string") return delta.delta;
	}
	if (typeof rec.text === "string" && rec.type !== "thinking_delta") return rec.text;
	return "";
}
async function invokeHarnessLlm(ctx, sessionId, system, user, maxTokens = 2048) {
	const llm = ctx.get("llm");
	if (!llm || typeof llm.stream !== "function") throw new Error("当前 DSH 宿主未挂载 LLM 服务（ctx.llm 不可用）");
	const route = resolveConversationModelRoute(ctx, sessionId);
	if (!route) throw new Error("未能解析当前会话或默认模型路由，请先在 DeepSeek Harness 设置中配置可用模型");
	let messageObj = {
		role: "user",
		content: [{
			type: "text",
			text: user
		}],
		source: { kind: "plugin:docx-polisher" }
	};
	let assembler;
	try {
		const dshLlm = await import("@deepseek-ai/dsh-llm");
		if (typeof dshLlm.createUserMessage === "function") messageObj = dshLlm.createUserMessage({
			content: [{
				type: "text",
				text: user
			}],
			source: { kind: "plugin:docx-polisher" }
		});
		if (typeof dshLlm.BlockAssembler === "function") assembler = new dshLlm.BlockAssembler();
	} catch {}
	const effort = await resolveLowestEffort(llm, route);
	let fallbackText = "";
	for await (const chunk of llm.stream({
		provider: route.provider,
		model: route.model,
		messages: [messageObj],
		system,
		maxTokens,
		signal: AbortSignal.timeout(9e4),
		...effort ? { reasoningEffort: effort } : {}
	})) {
		if (assembler) assembler.push(chunk);
		fallbackText += extractTextFromChunk(chunk);
	}
	const assembledBlocks = typeof assembler?.blocks === "function" ? assembler.blocks() : typeof assembler?.finalize === "function" ? assembler.finalize() : void 0;
	const text = (assembledBlocks ? assembledBlocks.filter((b) => b.type === "text" && typeof b.text === "string").map((b) => b.text).join("") : fallbackText).trim();
	if (!text) {
		const finishKind = typeof assembler?.finish?.kind === "string" ? assembler.finish.kind : "unknown";
		throw new Error(`模型返回内容为空（finish=${finishKind}），请重试或检查模型配置`);
	}
	return {
		text,
		route
	};
}
function createHarnessInvoker(ctx, sessionId) {
	return async ({ system, user, maxTokens }) => {
		const { text, route } = await invokeHarnessLlm(ctx, sessionId, system, user, maxTokens);
		return {
			text,
			provider: route.provider,
			model: route.model
		};
	};
}
async function runSelectionAi(ctx, params) {
	return runSelectionAiWithInvoker(createHarnessInvoker(ctx, params.sessionId), params);
}
async function runDocumentAiOptimize(ctx, params) {
	return runDocumentAiOptimizeWithInvoker(createHarnessInvoker(ctx, params.sessionId), params);
}

//#endregion
//#region src/host/agent-tools.ts
function defaultOptimizedPathOf(sourcePath) {
	const dir = dirname(sourcePath);
	const ext = extname(sourcePath) || ".docx";
	const base = basename(sourcePath, ext);
	if (base.endsWith("_optimized")) return sourcePath;
	return join(dir, `${base}_optimized${ext}`);
}
function resolveDocPath(raw, cwd) {
	return resolve(isAbsolute(raw) ? raw : join(cwd, raw));
}
async function wrapTool(spec) {
	try {
		const mod = await import("@deepseek-ai/dsh-tools");
		if (typeof mod.defineTool === "function") return mod.defineTool(spec);
	} catch {}
	return spec;
}
async function registerDocxPolisherTools(ctx, templateStore, resolveCwd) {
	const disposers = [];
	const getCwd = async (exec) => {
		const sid = exec.agent?.session?.id;
		return sid ? resolveCwd(sid) : process.cwd();
	};
	const inspectTool = await wrapTool({
		name: "docx_inspect",
		description: "Inspect a Word (.docx) document against a format compliance template (default: GB/T 9704 official Chinese document standard, or academic / business / custom template). Returns compliance score, page setup, structured diagnostics, existing comments, and indexed paragraphs.",
		parameters: {
			path: {
				type: "string",
				required: true,
				description: "Absolute or workspace-relative path to the .docx file."
			},
			templateId: {
				type: "string",
				description: "Optional template id: \"gbt9704\", \"academic\", \"business\", or a saved custom template id. Defaults to the active template."
			}
		},
		output: {
			schema: {
				type: "object",
				additionalProperties: true,
				properties: {}
			},
			render: (_args, value) => {
				const res = value;
				const topIssues = (res.diagnostics ?? []).slice(0, 8).map((d) => `- [${d.severity}] ${d.title}: ${d.message}`).join("\n");
				return [{
					type: "text",
					text: `《${basename(res.filePath)}》规范体检完成（模板：${res.templateName}）\n合规评分：${res.score}/100 | 段落数：${res.summary.totalParagraphs} | 错误：${res.summary.errorCount} | 警告：${res.summary.warningCount}\n${topIssues || "未发现明显格式问题。"}`
				}];
			}
		},
		execute: async (args, exec) => {
			exec.signal.throwIfAborted();
			const cwd = await getCwd(exec);
			const fullPath = resolveDocPath(args.path, cwd);
			return inspectDocxBuffer(await readFile(fullPath), fullPath, await templateStore.get(args.templateId));
		}
	});
	disposers.push(ctx.tools.register(inspectTool));
	const formatTool = await wrapTool({
		name: "docx_format",
		description: "Format a Word (.docx) document to conform to the selected template (default GB/T 9704). Writes a new copy (*_optimized.docx by default) without overwriting the original, optionally recording Word Track Changes and Comments explaining the format corrections.",
		parameters: {
			path: {
				type: "string",
				required: true,
				description: "Absolute or workspace-relative path to the source .docx file."
			},
			outputPath: {
				type: "string",
				description: "Optional output .docx path. Defaults to sibling *_optimized.docx."
			},
			templateId: {
				type: "string",
				description: "Optional template id (\"gbt9704\", \"academic\", \"business\", or custom)."
			},
			outputMode: {
				type: "string",
				description: "\"track-changes\" (default) or \"clean\"."
			},
			addFormatComments: {
				type: "boolean",
				description: "Whether to attach Word comments explaining format fixes."
			}
		},
		output: {
			schema: {
				type: "object",
				additionalProperties: true,
				properties: {}
			},
			render: (_args, value) => {
				const res = value;
				return [{
					type: "text",
					text: `格式规范化完成：已输出至 ${res.outputPath}\n修复项：${res.formatFixesApplied} | 批注：${res.commentsAdded} | 修复后合规评分：${res.inspectAfter.score}/100`
				}];
			}
		},
		execute: async (args, exec) => {
			exec.signal.throwIfAborted();
			const cwd = await getCwd(exec);
			const sourcePath = resolveDocPath(args.path, cwd);
			const outPath = args.outputPath ? resolveDocPath(args.outputPath, cwd) : defaultOptimizedPathOf(sourcePath);
			const tpl = await templateStore.get(args.templateId);
			const result = await applyDocxFixesAndEdits(await readFile(sourcePath), {
				template: tpl,
				applyFormatFixes: true,
				outputMode: args.outputMode ?? tpl.output.defaultMode,
				addFormatComments: args.addFormatComments ?? tpl.output.addFormatComments,
				outputFilePathForReport: outPath
			});
			await writeFile(outPath, result.buffer);
			return {
				outputPath: outPath,
				formatFixesApplied: result.formatFixesApplied,
				contentEditsApplied: result.contentEditsApplied,
				commentsAdded: result.commentsAdded,
				inspectAfter: result.inspectAfter
			};
		}
	});
	disposers.push(ctx.tools.register(formatTool));
	const optimizeTool = await wrapTool({
		name: "docx_optimize",
		description: "Apply paragraph or selection-span content optimizations, proofreading edits, or verification comments to a Word (.docx) document as Word Track Changes (<w:del>/<w:ins>) and Comments (comments.xml), writing to *_optimized.docx by default. Can optionally also apply format standardization in the same pass.",
		parameters: {
			path: {
				type: "string",
				required: true,
				description: "Absolute or workspace-relative path to the source .docx file."
			},
			outputPath: {
				type: "string",
				description: "Optional output .docx path. Defaults to sibling *_optimized.docx."
			},
			templateId: {
				type: "string",
				description: "Optional template id for formatting and author defaults."
			},
			applyFormatFixes: {
				type: "boolean",
				description: "Whether to also apply template format rules (default false)."
			},
			outputMode: {
				type: "string",
				description: "\"track-changes\" (default) or \"clean\"."
			},
			edits: {
				type: "array",
				required: true,
				description: "List of edits: [{ paragraphIndex: number, targetSpan?: string, originalText: string, suggestedText: string, reason?: string, action?: \"track-changes\"|\"comment-only\"|\"replace\" }]."
			}
		},
		output: {
			schema: {
				type: "object",
				additionalProperties: true,
				properties: {}
			},
			render: (_args, value) => {
				const res = value;
				return [{
					type: "text",
					text: `内容优化已写入：${res.outputPath}\n正文修订/替换：${res.contentEditsApplied} 处 | 批注：${res.commentsAdded} 条 | 格式修复：${res.formatFixesApplied} 项`
				}];
			}
		},
		execute: async (args, exec) => {
			exec.signal.throwIfAborted();
			const cwd = await getCwd(exec);
			const sourcePath = resolveDocPath(args.path, cwd);
			const outPath = args.outputPath ? resolveDocPath(args.outputPath, cwd) : defaultOptimizedPathOf(sourcePath);
			const tpl = await templateStore.get(args.templateId);
			const buf = await readFile(sourcePath);
			const suggestions = (args.edits ?? []).map((e) => ({
				paragraphIndex: e.paragraphIndex,
				targetSpan: e.targetSpan,
				originalText: e.originalText ?? "",
				suggestedText: e.suggestedText,
				reason: e.reason,
				action: e.action ?? (args.outputMode === "clean" ? "replace" : "track-changes")
			}));
			const result = await applyDocxFixesAndEdits(buf, {
				template: tpl,
				applyFormatFixes: args.applyFormatFixes === true,
				suggestions,
				outputMode: args.outputMode ?? tpl.output.defaultMode,
				addFormatComments: tpl.output.addFormatComments,
				outputFilePathForReport: outPath
			});
			await writeFile(outPath, result.buffer);
			return {
				outputPath: outPath,
				formatFixesApplied: result.formatFixesApplied,
				contentEditsApplied: result.contentEditsApplied,
				commentsAdded: result.commentsAdded,
				inspectAfter: result.inspectAfter
			};
		}
	});
	disposers.push(ctx.tools.register(optimizeTool));
	return () => {
		for (const d of disposers) try {
			d();
		} catch {}
	};
}

//#endregion
//#region src/host/template-store.ts
function createNodeFsTemplateAdapter(homeDir) {
	const base = homeDir && homeDir.trim() !== "" ? homeDir : join(homedir(), ".dsh");
	const filePath = join(base, "docx-polisher-templates.json");
	const legacyFilePath = join(base, "govdoc-templates.json");
	return {
		async load() {
			for (const candidate of [filePath, legacyFilePath]) try {
				const text = await readFile(candidate, "utf8");
				return JSON.parse(text);
			} catch {}
			return null;
		},
		async save(data) {
			await mkdir(dirname(filePath), { recursive: true });
			await writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
		}
	};
}
var TemplateStore = class extends TemplateRegistry {
	constructor(homeDir) {
		super(createNodeFsTemplateAdapter(homeDir));
	}
};

//#endregion
//#region src/host/index.ts
const name = "docx-polisher";
const inject = [
	"webServer",
	"sessions",
	"connection",
	"tools"
];
const MAX_JSON_BYTES = 4 * 1024 * 1024;
function writeJson(res, status, body) {
	if (res.headersSent) return;
	const payload = JSON.stringify(body);
	res.writeHead(status, {
		"content-type": "application/json; charset=utf-8",
		"cache-control": "no-store",
		"x-content-type-options": "nosniff"
	});
	res.end(payload);
}
async function readJsonBody(req) {
	const chunks = [];
	let total = 0;
	for await (const chunk of req) {
		const buf = typeof chunk === "string" ? Buffer.from(chunk, "utf8") : chunk;
		total += buf.byteLength;
		if (total > MAX_JSON_BYTES) throw new Error("请求体超过大小限制");
		chunks.push(buf);
	}
	const text = Buffer.concat(chunks).toString("utf8").trim();
	if (!text) return {};
	const parsed = JSON.parse(text);
	if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("请求体必须为 JSON 对象");
	return parsed;
}
function expandHome(raw) {
	if (raw === "~") return homedir();
	if (raw.startsWith("~/") || raw.startsWith("~\\")) return join(homedir(), raw.slice(2));
	return raw;
}
function resolveDocxPath(cwd, rawPath) {
	const expanded = expandHome(rawPath.trim());
	const target = resolve(isAbsolute(expanded) ? expanded : join(cwd, expanded));
	if (!target.toLowerCase().endsWith(".docx")) throw new Error("仅支持处理 .docx 格式的 Word 文档");
	return target;
}
async function resolveSessionCwd(ctx, sessionId, clientCwd) {
	const session = ctx.sessions.get(sessionId);
	if (session) {
		const live = ctx.get("workingDirectory")?.get(session) ?? session.header.cwd;
		if (live && live.trim() !== "") return live;
	}
	try {
		const persisted = await ctx.get("sessionPersistence")?.stat?.(sessionId);
		if (persisted?.header?.cwd) return persisted.header.cwd;
	} catch {}
	if (clientCwd && clientCwd.trim() !== "") return clientCwd;
	return process.cwd();
}
function createFence(ctx) {
	const admitted = (verdict) => !(verdict !== null && typeof verdict === "object" && "rejection" in verdict);
	let admitThroughProvider;
	ctx.inject(["connection.authentication"], (providerCtx) => {
		const connection = providerCtx.connection;
		if (typeof connection?.admit === "function") admitThroughProvider = (req) => admitted(connection.admit(req));
	});
	return (req) => {
		const connection = ctx.connection;
		if (typeof connection.requestRejection === "function") return connection.requestRejection(req) === void 0;
		if (admitThroughProvider) return admitThroughProvider(req);
		if (typeof connection.admit === "function") return admitted(connection.admit(req));
		return false;
	};
}
function apply(ctx) {
	const fence = createFence(ctx);
	const templateStore = new TemplateStore(ctx.profileContext?.home);
	let toolsDisposer;
	let disposed = false;
	registerDocxPolisherTools(ctx, templateStore, (sid) => resolveSessionCwd(ctx, sid)).then((d) => {
		if (disposed) d();
		else toolsDisposer = d;
	}).catch((err) => {
		ctx.logger?.warn?.("docx-polisher: failed to register agent tools: %s", String(err));
	});
	ctx.effect(() => () => {
		disposed = true;
		toolsDisposer?.();
	});
	ctx.effect(() => ctx.webServer.register({
		kind: "exact",
		path: "/docx-polisher/file",
		handler: async (req, res) => {
			if (!fence(req)) {
				writeJson(res, 403, {
					ok: false,
					error: "forbidden"
				});
				return;
			}
			if (req.method !== "GET") {
				writeJson(res, 405, {
					ok: false,
					error: "method not allowed"
				});
				return;
			}
			try {
				const url = new URL(req.url ?? "/", "http://dsh.internal");
				const sessionId = url.searchParams.get("sessionId") ?? "";
				const rawPath = url.searchParams.get("path") ?? "";
				const clientCwd = url.searchParams.get("cwd") ?? void 0;
				if (!rawPath) throw new Error("缺少 path 参数");
				const target = resolveDocxPath(await resolveSessionCwd(ctx, sessionId, clientCwd), rawPath);
				if (!(await stat(target)).isFile()) throw new Error("目标路径不是文件");
				const bytes = await readFile(target);
				res.writeHead(200, {
					"content-type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
					"cache-control": "no-store",
					"x-content-type-options": "nosniff",
					"content-disposition": `inline; filename*=UTF-8''${encodeURIComponent(basename(target))}`
				});
				res.end(bytes);
			} catch (err) {
				writeJson(res, 400, {
					ok: false,
					error: err instanceof Error ? err.message : String(err)
				});
			}
		}
	}));
	ctx.effect(() => ctx.webServer.register({
		kind: "exact",
		path: "/docx-polisher/preview-original",
		handler: async (req, res) => {
			if (!fence(req)) {
				writeJson(res, 403, {
					ok: false,
					error: "forbidden"
				});
				return;
			}
			if (req.method !== "POST") {
				writeJson(res, 405, {
					ok: false,
					error: "method not allowed"
				});
				return;
			}
			try {
				const body = await readJsonBody(req);
				const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
				const clientCwd = typeof body.cwd === "string" ? body.cwd : void 0;
				const sourcePath = typeof body.sourcePath === "string" ? body.sourcePath : "";
				if (!sourcePath) throw new Error("缺少 sourcePath");
				const cleanOrig = await revertTrackedChangesToOriginalBuffer(await readFile(resolveDocxPath(await resolveSessionCwd(ctx, sessionId, clientCwd), sourcePath)));
				res.writeHead(200, {
					"content-type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
					"cache-control": "no-store"
				});
				res.end(cleanOrig);
			} catch (err) {
				writeJson(res, 400, {
					ok: false,
					error: err instanceof Error ? err.message : String(err)
				});
			}
		}
	}));
	ctx.effect(() => ctx.webServer.register({
		kind: "exact",
		path: "/docx-polisher/preview-drafts",
		handler: async (req, res) => {
			if (!fence(req)) {
				writeJson(res, 403, {
					ok: false,
					error: "forbidden"
				});
				return;
			}
			if (req.method !== "POST") {
				writeJson(res, 405, {
					ok: false,
					error: "method not allowed"
				});
				return;
			}
			try {
				const body = await readJsonBody(req);
				const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
				const clientCwd = typeof body.cwd === "string" ? body.cwd : void 0;
				const sourcePath = typeof body.sourcePath === "string" ? body.sourcePath : "";
				const templateId = typeof body.templateId === "string" ? body.templateId : void 0;
				const suggestions = Array.isArray(body.suggestions) ? body.suggestions : [];
				if (!sourcePath) throw new Error("缺少 sourcePath");
				const fullPath = resolveDocxPath(await resolveSessionCwd(ctx, sessionId, clientCwd), sourcePath);
				const buf = await readFile(fullPath);
				if (!suggestions || suggestions.length === 0) {
					res.writeHead(200, {
						"content-type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
						"cache-control": "no-store"
					});
					res.end(buf);
					return;
				}
				const tpl = await templateStore.get(templateId);
				const result = await applyDocxFixesAndEdits(buf, {
					template: tpl,
					applyFormatFixes: false,
					suggestions,
					outputMode: "track-changes",
					addFormatComments: false,
					authorName: tpl.output.authorName,
					outputFilePathForReport: fullPath
				});
				res.writeHead(200, {
					"content-type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
					"cache-control": "no-store"
				});
				res.end(result.buffer);
			} catch (err) {
				writeJson(res, 400, {
					ok: false,
					error: err instanceof Error ? err.message : String(err)
				});
			}
		}
	}));
	ctx.effect(() => ctx.webServer.register({
		kind: "prefix",
		path: "/docx-polisher/api",
		handler: async (req, res) => {
			if (!fence(req)) {
				writeJson(res, 403, {
					ok: false,
					error: "forbidden"
				});
				return;
			}
			if (req.method !== "POST") {
				writeJson(res, 405, {
					ok: false,
					error: "method not allowed"
				});
				return;
			}
			const pathname = new URL(req.url ?? "/", "http://dsh.internal").pathname;
			const method = pathname.startsWith("/docx-polisher/api/") ? pathname.slice(19) : "";
			try {
				const body = await readJsonBody(req);
				if (method === "templates.list") {
					writeJson(res, 200, {
						ok: true,
						data: await templateStore.list()
					});
					return;
				}
				if (method === "templates.save") {
					const tpl = body.template;
					if (!tpl || typeof tpl !== "object") throw new Error("缺少 template 对象");
					const saved = await templateStore.save(tpl);
					if (body.setActive === true) await templateStore.setActive(saved.id);
					writeJson(res, 200, {
						ok: true,
						data: saved
					});
					return;
				}
				if (method === "templates.reset") {
					const id = typeof body.id === "string" ? body.id : "";
					if (!id) throw new Error("缺少模板 id");
					writeJson(res, 200, {
						ok: true,
						data: await templateStore.resetBuiltin(id)
					});
					return;
				}
				if (method === "templates.delete") {
					const id = typeof body.id === "string" ? body.id : "";
					if (!id) throw new Error("缺少模板 id");
					await templateStore.remove(id);
					writeJson(res, 200, {
						ok: true,
						data: { deleted: id }
					});
					return;
				}
				if (method === "templates.setActive") {
					const id = typeof body.id === "string" ? body.id : "";
					if (!id) throw new Error("缺少模板 id");
					await templateStore.setActive(id);
					writeJson(res, 200, {
						ok: true,
						data: { activeTemplateId: id }
					});
					return;
				}
				if (method === "templates.extractFromDocx") {
					const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
					const clientCwd = typeof body.cwd === "string" ? body.cwd : void 0;
					const rawPath = typeof body.path === "string" ? body.path : "";
					const templateName = typeof body.name === "string" ? body.name : "";
					if (!rawPath) throw new Error("缺少参考文档 path");
					const fullPath = resolveDocxPath(await resolveSessionCwd(ctx, sessionId, clientCwd), rawPath);
					const extracted = await extractTemplateFromDocx(await readFile(fullPath), templateName || `${basename(fullPath, ".docx")} 规范`);
					const saved = await templateStore.save(extracted);
					await templateStore.setActive(saved.id);
					writeJson(res, 200, {
						ok: true,
						data: saved
					});
					return;
				}
				if (method === "doc.inspect") {
					const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
					const clientCwd = typeof body.cwd === "string" ? body.cwd : void 0;
					const rawPath = typeof body.path === "string" ? body.path : "";
					const templateId = typeof body.templateId === "string" ? body.templateId : void 0;
					if (!rawPath) throw new Error("缺少文档 path");
					const fullPath = resolveDocxPath(await resolveSessionCwd(ctx, sessionId, clientCwd), rawPath);
					writeJson(res, 200, {
						ok: true,
						data: await inspectDocxBuffer(await readFile(fullPath), fullPath, await templateStore.get(templateId))
					});
					return;
				}
				if (method === "doc.apply") {
					const reqPayload = body;
					if (!reqPayload.sourcePath) throw new Error("缺少 sourcePath");
					const cwd = await resolveSessionCwd(ctx, reqPayload.sessionId ?? "", reqPayload.cwd);
					const sourceFull = resolveDocxPath(cwd, reqPayload.sourcePath);
					const outFull = reqPayload.outputPath ? resolveDocxPath(cwd, reqPayload.outputPath) : defaultOptimizedPathOf(sourceFull);
					const tpl = reqPayload.templateOverride ?? await templateStore.get(reqPayload.templateId);
					const result = await applyDocxFixesAndEdits(await readFile(sourceFull), {
						template: tpl,
						applyFormatFixes: reqPayload.applyFormatFixes === true,
						fixCategories: reqPayload.fixCategories,
						suggestions: reqPayload.suggestions,
						outputMode: reqPayload.outputMode ?? tpl.output.defaultMode,
						addFormatComments: reqPayload.addFormatComments ?? tpl.output.addFormatComments,
						authorName: reqPayload.authorName ?? tpl.output.authorName,
						outputFilePathForReport: outFull
					});
					await writeFile(outFull, result.buffer);
					writeJson(res, 200, {
						ok: true,
						data: {
							outputPath: outFull,
							formatFixesApplied: result.formatFixesApplied,
							contentEditsApplied: result.contentEditsApplied,
							commentsAdded: result.commentsAdded,
							inspectAfter: result.inspectAfter
						}
					});
					return;
				}
				if (method === "doc.optimizeSelection") {
					const reqPayload = body;
					if (!reqPayload.path || !reqPayload.selectedText) throw new Error("缺少 path 或 selectedText");
					const fullPath = resolveDocxPath(await resolveSessionCwd(ctx, reqPayload.sessionId ?? "", reqPayload.cwd), reqPayload.path);
					const tpl = await templateStore.get(reqPayload.templateId);
					const report = await inspectDocxBuffer(await readFile(fullPath), fullPath, tpl);
					writeJson(res, 200, {
						ok: true,
						data: await runSelectionAi(ctx, {
							sessionId: reqPayload.sessionId ?? "",
							paragraphs: report.paragraphs,
							template: tpl,
							mode: reqPayload.mode ?? "polish",
							selectedText: reqPayload.selectedText,
							paragraphIndex: reqPayload.paragraphIndex,
							contextBefore: reqPayload.contextBefore,
							contextAfter: reqPayload.contextAfter,
							customInstruction: reqPayload.customInstruction
						})
					});
					return;
				}
				if (method === "doc.optimizeDocument") {
					const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
					const clientCwd = typeof body.cwd === "string" ? body.cwd : void 0;
					const rawPath = typeof body.path === "string" ? body.path : "";
					const templateId = typeof body.templateId === "string" ? body.templateId : void 0;
					const mode = typeof body.mode === "string" ? body.mode : "polish";
					const customInstruction = typeof body.customInstruction === "string" ? body.customInstruction : void 0;
					if (!rawPath) throw new Error("缺少文档 path");
					const fullPath = resolveDocxPath(await resolveSessionCwd(ctx, sessionId, clientCwd), rawPath);
					const tpl = await templateStore.get(templateId);
					writeJson(res, 200, {
						ok: true,
						data: await runDocumentAiOptimize(ctx, {
							sessionId,
							paragraphs: (await inspectDocxBuffer(await readFile(fullPath), fullPath, tpl)).paragraphs,
							template: tpl,
							mode,
							customInstruction
						})
					});
					return;
				}
				writeJson(res, 404, {
					ok: false,
					error: `未知接口: ${method}`
				});
			} catch (err) {
				writeJson(res, 400, {
					ok: false,
					error: err instanceof Error ? err.message : String(err)
				});
			}
		}
	}));
}

//#endregion
export { ACADEMIC_TEMPLATE, BUILTIN_TEMPLATES, BUSINESS_TEMPLATE, GBT9704_TEMPLATE, apply, applyDocxFixesAndEdits, extractTemplateFromDocx, inject, inspectDocxBuffer, name };