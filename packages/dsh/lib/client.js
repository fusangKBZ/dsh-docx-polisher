window.__ModuleLoader__.load({
	id: "docx-polisher",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;

//#region rolldown:runtime
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function() {
	return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
	if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
		key = keys[i];
		if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
			get: ((k) => from[k]).bind(null, key),
			enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
		});
	}
	return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", {
	value: mod,
	enumerable: true
}) : target, mod));

//#endregion
let react = require("react");
react = __toESM(react);
let react_dom = require("react-dom");
react_dom = __toESM(react_dom);
let react_jsx_runtime = require("react/jsx-runtime");
react_jsx_runtime = __toESM(react_jsx_runtime);

//#region ../../node_modules/.pnpm/diff@7.0.0/node_modules/diff/lib/index.mjs
function Diff() {}
Diff.prototype = {
	diff: function diff(oldString, newString) {
		var _options$timeout;
		var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
		var callback = options.callback;
		if (typeof options === "function") {
			callback = options;
			options = {};
		}
		var self$1 = this;
		function done(value) {
			value = self$1.postProcess(value, options);
			if (callback) {
				setTimeout(function() {
					callback(value);
				}, 0);
				return true;
			} else return value;
		}
		oldString = this.castInput(oldString, options);
		newString = this.castInput(newString, options);
		oldString = this.removeEmpty(this.tokenize(oldString, options));
		newString = this.removeEmpty(this.tokenize(newString, options));
		var newLen = newString.length, oldLen = oldString.length;
		var editLength = 1;
		var maxEditLength = newLen + oldLen;
		if (options.maxEditLength != null) maxEditLength = Math.min(maxEditLength, options.maxEditLength);
		var maxExecutionTime = (_options$timeout = options.timeout) !== null && _options$timeout !== void 0 ? _options$timeout : Infinity;
		var abortAfterTimestamp = Date.now() + maxExecutionTime;
		var bestPath = [{
			oldPos: -1,
			lastComponent: void 0
		}];
		var newPos = this.extractCommon(bestPath[0], newString, oldString, 0, options);
		if (bestPath[0].oldPos + 1 >= oldLen && newPos + 1 >= newLen) return done(buildValues(self$1, bestPath[0].lastComponent, newString, oldString, self$1.useLongestToken));
		var minDiagonalToConsider = -Infinity, maxDiagonalToConsider = Infinity;
		function execEditLength() {
			for (var diagonalPath = Math.max(minDiagonalToConsider, -editLength); diagonalPath <= Math.min(maxDiagonalToConsider, editLength); diagonalPath += 2) {
				var basePath = void 0;
				var removePath = bestPath[diagonalPath - 1], addPath = bestPath[diagonalPath + 1];
				if (removePath) bestPath[diagonalPath - 1] = void 0;
				var canAdd = false;
				if (addPath) {
					var addPathNewPos = addPath.oldPos - diagonalPath;
					canAdd = addPath && 0 <= addPathNewPos && addPathNewPos < newLen;
				}
				var canRemove = removePath && removePath.oldPos + 1 < oldLen;
				if (!canAdd && !canRemove) {
					bestPath[diagonalPath] = void 0;
					continue;
				}
				if (!canRemove || canAdd && removePath.oldPos < addPath.oldPos) basePath = self$1.addToPath(addPath, true, false, 0, options);
				else basePath = self$1.addToPath(removePath, false, true, 1, options);
				newPos = self$1.extractCommon(basePath, newString, oldString, diagonalPath, options);
				if (basePath.oldPos + 1 >= oldLen && newPos + 1 >= newLen) return done(buildValues(self$1, basePath.lastComponent, newString, oldString, self$1.useLongestToken));
				else {
					bestPath[diagonalPath] = basePath;
					if (basePath.oldPos + 1 >= oldLen) maxDiagonalToConsider = Math.min(maxDiagonalToConsider, diagonalPath - 1);
					if (newPos + 1 >= newLen) minDiagonalToConsider = Math.max(minDiagonalToConsider, diagonalPath + 1);
				}
			}
			editLength++;
		}
		if (callback) (function exec() {
			setTimeout(function() {
				if (editLength > maxEditLength || Date.now() > abortAfterTimestamp) return callback();
				if (!execEditLength()) exec();
			}, 0);
		})();
		else while (editLength <= maxEditLength && Date.now() <= abortAfterTimestamp) {
			var ret = execEditLength();
			if (ret) return ret;
		}
	},
	addToPath: function addToPath(path, added, removed, oldPosInc, options) {
		var last = path.lastComponent;
		if (last && !options.oneChangePerToken && last.added === added && last.removed === removed) return {
			oldPos: path.oldPos + oldPosInc,
			lastComponent: {
				count: last.count + 1,
				added,
				removed,
				previousComponent: last.previousComponent
			}
		};
		else return {
			oldPos: path.oldPos + oldPosInc,
			lastComponent: {
				count: 1,
				added,
				removed,
				previousComponent: last
			}
		};
	},
	extractCommon: function extractCommon(basePath, newString, oldString, diagonalPath, options) {
		var newLen = newString.length, oldLen = oldString.length, oldPos = basePath.oldPos, newPos = oldPos - diagonalPath, commonCount = 0;
		while (newPos + 1 < newLen && oldPos + 1 < oldLen && this.equals(oldString[oldPos + 1], newString[newPos + 1], options)) {
			newPos++;
			oldPos++;
			commonCount++;
			if (options.oneChangePerToken) basePath.lastComponent = {
				count: 1,
				previousComponent: basePath.lastComponent,
				added: false,
				removed: false
			};
		}
		if (commonCount && !options.oneChangePerToken) basePath.lastComponent = {
			count: commonCount,
			previousComponent: basePath.lastComponent,
			added: false,
			removed: false
		};
		basePath.oldPos = oldPos;
		return newPos;
	},
	equals: function equals(left, right, options) {
		if (options.comparator) return options.comparator(left, right);
		else return left === right || options.ignoreCase && left.toLowerCase() === right.toLowerCase();
	},
	removeEmpty: function removeEmpty(array) {
		var ret = [];
		for (var i = 0; i < array.length; i++) if (array[i]) ret.push(array[i]);
		return ret;
	},
	castInput: function castInput(value) {
		return value;
	},
	tokenize: function tokenize(value) {
		return Array.from(value);
	},
	join: function join(chars) {
		return chars.join("");
	},
	postProcess: function postProcess(changeObjects) {
		return changeObjects;
	}
};
function buildValues(diff, lastComponent, newString, oldString, useLongestToken) {
	var components = [];
	var nextComponent;
	while (lastComponent) {
		components.push(lastComponent);
		nextComponent = lastComponent.previousComponent;
		delete lastComponent.previousComponent;
		lastComponent = nextComponent;
	}
	components.reverse();
	var componentPos = 0, componentLen = components.length, newPos = 0, oldPos = 0;
	for (; componentPos < componentLen; componentPos++) {
		var component = components[componentPos];
		if (!component.removed) {
			if (!component.added && useLongestToken) {
				var value = newString.slice(newPos, newPos + component.count);
				value = value.map(function(value$1, i) {
					var oldValue = oldString[oldPos + i];
					return oldValue.length > value$1.length ? oldValue : value$1;
				});
				component.value = diff.join(value);
			} else component.value = diff.join(newString.slice(newPos, newPos + component.count));
			newPos += component.count;
			if (!component.added) oldPos += component.count;
		} else {
			component.value = diff.join(oldString.slice(oldPos, oldPos + component.count));
			oldPos += component.count;
		}
	}
	return components;
}
var characterDiff = new Diff();
function diffChars(oldStr, newStr, options) {
	return characterDiff.diff(oldStr, newStr, options);
}
function longestCommonPrefix(str1, str2) {
	var i;
	for (i = 0; i < str1.length && i < str2.length; i++) if (str1[i] != str2[i]) return str1.slice(0, i);
	return str1.slice(0, i);
}
function longestCommonSuffix(str1, str2) {
	var i;
	if (!str1 || !str2 || str1[str1.length - 1] != str2[str2.length - 1]) return "";
	for (i = 0; i < str1.length && i < str2.length; i++) if (str1[str1.length - (i + 1)] != str2[str2.length - (i + 1)]) return str1.slice(-i);
	return str1.slice(-i);
}
function replacePrefix(string, oldPrefix, newPrefix) {
	if (string.slice(0, oldPrefix.length) != oldPrefix) throw Error("string ".concat(JSON.stringify(string), " doesn't start with prefix ").concat(JSON.stringify(oldPrefix), "; this is a bug"));
	return newPrefix + string.slice(oldPrefix.length);
}
function replaceSuffix(string, oldSuffix, newSuffix) {
	if (!oldSuffix) return string + newSuffix;
	if (string.slice(-oldSuffix.length) != oldSuffix) throw Error("string ".concat(JSON.stringify(string), " doesn't end with suffix ").concat(JSON.stringify(oldSuffix), "; this is a bug"));
	return string.slice(0, -oldSuffix.length) + newSuffix;
}
function removePrefix(string, oldPrefix) {
	return replacePrefix(string, oldPrefix, "");
}
function removeSuffix(string, oldSuffix) {
	return replaceSuffix(string, oldSuffix, "");
}
function maximumOverlap(string1, string2) {
	return string2.slice(0, overlapCount(string1, string2));
}
function overlapCount(a, b) {
	var startA = 0;
	if (a.length > b.length) startA = a.length - b.length;
	var endB = b.length;
	if (a.length < b.length) endB = a.length;
	var map = Array(endB);
	var k = 0;
	map[0] = 0;
	for (var j = 1; j < endB; j++) {
		if (b[j] == b[k]) map[j] = map[k];
		else map[j] = k;
		while (k > 0 && b[j] != b[k]) k = map[k];
		if (b[j] == b[k]) k++;
	}
	k = 0;
	for (var i = startA; i < a.length; i++) {
		while (k > 0 && a[i] != b[k]) k = map[k];
		if (a[i] == b[k]) k++;
	}
	return k;
}
var extendedWordChars = "a-zA-Z0-9_\\u{C0}-\\u{FF}\\u{D8}-\\u{F6}\\u{F8}-\\u{2C6}\\u{2C8}-\\u{2D7}\\u{2DE}-\\u{2FF}\\u{1E00}-\\u{1EFF}";
var tokenizeIncludingWhitespace = new RegExp("[".concat(extendedWordChars, "]+|\\s+|[^").concat(extendedWordChars, "]"), "ug");
var wordDiff = new Diff();
wordDiff.equals = function(left, right, options) {
	if (options.ignoreCase) {
		left = left.toLowerCase();
		right = right.toLowerCase();
	}
	return left.trim() === right.trim();
};
wordDiff.tokenize = function(value) {
	var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
	var parts;
	if (options.intlSegmenter) {
		if (options.intlSegmenter.resolvedOptions().granularity != "word") throw new Error("The segmenter passed must have a granularity of \"word\"");
		parts = Array.from(options.intlSegmenter.segment(value), function(segment) {
			return segment.segment;
		});
	} else parts = value.match(tokenizeIncludingWhitespace) || [];
	var tokens = [];
	var prevPart = null;
	parts.forEach(function(part) {
		if (/\s/.test(part)) if (prevPart == null) tokens.push(part);
		else tokens.push(tokens.pop() + part);
		else if (/\s/.test(prevPart)) if (tokens[tokens.length - 1] == prevPart) tokens.push(tokens.pop() + part);
		else tokens.push(prevPart + part);
		else tokens.push(part);
		prevPart = part;
	});
	return tokens;
};
wordDiff.join = function(tokens) {
	return tokens.map(function(token, i) {
		if (i == 0) return token;
		else return token.replace(/^\s+/, "");
	}).join("");
};
wordDiff.postProcess = function(changes, options) {
	if (!changes || options.oneChangePerToken) return changes;
	var lastKeep = null;
	var insertion = null;
	var deletion = null;
	changes.forEach(function(change) {
		if (change.added) insertion = change;
		else if (change.removed) deletion = change;
		else {
			if (insertion || deletion) dedupeWhitespaceInChangeObjects(lastKeep, deletion, insertion, change);
			lastKeep = change;
			insertion = null;
			deletion = null;
		}
	});
	if (insertion || deletion) dedupeWhitespaceInChangeObjects(lastKeep, deletion, insertion, null);
	return changes;
};
function dedupeWhitespaceInChangeObjects(startKeep, deletion, insertion, endKeep) {
	if (deletion && insertion) {
		var oldWsPrefix = deletion.value.match(/^\s*/)[0];
		var oldWsSuffix = deletion.value.match(/\s*$/)[0];
		var newWsPrefix = insertion.value.match(/^\s*/)[0];
		var newWsSuffix = insertion.value.match(/\s*$/)[0];
		if (startKeep) {
			var commonWsPrefix = longestCommonPrefix(oldWsPrefix, newWsPrefix);
			startKeep.value = replaceSuffix(startKeep.value, newWsPrefix, commonWsPrefix);
			deletion.value = removePrefix(deletion.value, commonWsPrefix);
			insertion.value = removePrefix(insertion.value, commonWsPrefix);
		}
		if (endKeep) {
			var commonWsSuffix = longestCommonSuffix(oldWsSuffix, newWsSuffix);
			endKeep.value = replacePrefix(endKeep.value, newWsSuffix, commonWsSuffix);
			deletion.value = removeSuffix(deletion.value, commonWsSuffix);
			insertion.value = removeSuffix(insertion.value, commonWsSuffix);
		}
	} else if (insertion) {
		if (startKeep) insertion.value = insertion.value.replace(/^\s*/, "");
		if (endKeep) endKeep.value = endKeep.value.replace(/^\s*/, "");
	} else if (startKeep && endKeep) {
		var newWsFull = endKeep.value.match(/^\s*/)[0], delWsStart = deletion.value.match(/^\s*/)[0], delWsEnd = deletion.value.match(/\s*$/)[0];
		var newWsStart = longestCommonPrefix(newWsFull, delWsStart);
		deletion.value = removePrefix(deletion.value, newWsStart);
		var newWsEnd = longestCommonSuffix(removePrefix(newWsFull, newWsStart), delWsEnd);
		deletion.value = removeSuffix(deletion.value, newWsEnd);
		endKeep.value = replacePrefix(endKeep.value, newWsFull, newWsEnd);
		startKeep.value = replaceSuffix(startKeep.value, newWsFull, newWsFull.slice(0, newWsFull.length - newWsEnd.length));
	} else if (endKeep) {
		var endKeepWsPrefix = endKeep.value.match(/^\s*/)[0];
		var deletionWsSuffix = deletion.value.match(/\s*$/)[0];
		var overlap = maximumOverlap(deletionWsSuffix, endKeepWsPrefix);
		deletion.value = removeSuffix(deletion.value, overlap);
	} else if (startKeep) {
		var startKeepWsSuffix = startKeep.value.match(/\s*$/)[0];
		var deletionWsPrefix = deletion.value.match(/^\s*/)[0];
		var _overlap = maximumOverlap(startKeepWsSuffix, deletionWsPrefix);
		deletion.value = removePrefix(deletion.value, _overlap);
	}
}
var wordWithSpaceDiff = new Diff();
wordWithSpaceDiff.tokenize = function(value) {
	var regex = new RegExp("(\\r?\\n)|[".concat(extendedWordChars, "]+|[^\\S\\n\\r]+|[^").concat(extendedWordChars, "]"), "ug");
	return value.match(regex) || [];
};
var lineDiff = new Diff();
lineDiff.tokenize = function(value, options) {
	if (options.stripTrailingCr) value = value.replace(/\r\n/g, "\n");
	var retLines = [], linesAndNewlines = value.split(/(\n|\r\n)/);
	if (!linesAndNewlines[linesAndNewlines.length - 1]) linesAndNewlines.pop();
	for (var i = 0; i < linesAndNewlines.length; i++) {
		var line = linesAndNewlines[i];
		if (i % 2 && !options.newlineIsToken) retLines[retLines.length - 1] += line;
		else retLines.push(line);
	}
	return retLines;
};
lineDiff.equals = function(left, right, options) {
	if (options.ignoreWhitespace) {
		if (!options.newlineIsToken || !left.includes("\n")) left = left.trim();
		if (!options.newlineIsToken || !right.includes("\n")) right = right.trim();
	} else if (options.ignoreNewlineAtEof && !options.newlineIsToken) {
		if (left.endsWith("\n")) left = left.slice(0, -1);
		if (right.endsWith("\n")) right = right.slice(0, -1);
	}
	return Diff.prototype.equals.call(this, left, right, options);
};
var sentenceDiff = new Diff();
sentenceDiff.tokenize = function(value) {
	return value.split(/(\S.+?[.!?])(?=\s+|$)/);
};
var cssDiff = new Diff();
cssDiff.tokenize = function(value) {
	return value.split(/([{}:;,]|\s+)/);
};
function _typeof(o) {
	"@babel/helpers - typeof";
	return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o$1) {
		return typeof o$1;
	} : function(o$1) {
		return o$1 && "function" == typeof Symbol && o$1.constructor === Symbol && o$1 !== Symbol.prototype ? "symbol" : typeof o$1;
	}, _typeof(o);
}
var jsonDiff = new Diff();
jsonDiff.useLongestToken = true;
jsonDiff.tokenize = lineDiff.tokenize;
jsonDiff.castInput = function(value, options) {
	var undefinedReplacement = options.undefinedReplacement, _options$stringifyRep = options.stringifyReplacer, stringifyReplacer = _options$stringifyRep === void 0 ? function(k, v) {
		return typeof v === "undefined" ? undefinedReplacement : v;
	} : _options$stringifyRep;
	return typeof value === "string" ? value : JSON.stringify(canonicalize(value, null, null, stringifyReplacer), stringifyReplacer, "  ");
};
jsonDiff.equals = function(left, right, options) {
	return Diff.prototype.equals.call(jsonDiff, left.replace(/,([\r\n])/g, "$1"), right.replace(/,([\r\n])/g, "$1"), options);
};
function canonicalize(obj, stack, replacementStack, replacer, key) {
	stack = stack || [];
	replacementStack = replacementStack || [];
	if (replacer) obj = replacer(key, obj);
	var i;
	for (i = 0; i < stack.length; i += 1) if (stack[i] === obj) return replacementStack[i];
	var canonicalizedObj;
	if ("[object Array]" === Object.prototype.toString.call(obj)) {
		stack.push(obj);
		canonicalizedObj = new Array(obj.length);
		replacementStack.push(canonicalizedObj);
		for (i = 0; i < obj.length; i += 1) canonicalizedObj[i] = canonicalize(obj[i], stack, replacementStack, replacer, key);
		stack.pop();
		replacementStack.pop();
		return canonicalizedObj;
	}
	if (obj && obj.toJSON) obj = obj.toJSON();
	if (_typeof(obj) === "object" && obj !== null) {
		stack.push(obj);
		canonicalizedObj = {};
		replacementStack.push(canonicalizedObj);
		var sortedKeys = [], _key;
		for (_key in obj)
 /* istanbul ignore else */
		if (Object.prototype.hasOwnProperty.call(obj, _key)) sortedKeys.push(_key);
		sortedKeys.sort();
		for (i = 0; i < sortedKeys.length; i += 1) {
			_key = sortedKeys[i];
			canonicalizedObj[_key] = canonicalize(obj[_key], stack, replacementStack, replacer, _key);
		}
		stack.pop();
		replacementStack.pop();
	} else canonicalizedObj = obj;
	return canonicalizedObj;
}
var arrayDiff = new Diff();
arrayDiff.tokenize = function(value) {
	return value.slice();
};
arrayDiff.join = arrayDiff.removeEmpty = function(value) {
	return value;
};

//#endregion
//#region ../../node_modules/.pnpm/jszip@3.10.2/node_modules/jszip/dist/jszip.min.js
var require_jszip_min = /* @__PURE__ */ __commonJS({ "../../node_modules/.pnpm/jszip@3.10.2/node_modules/jszip/dist/jszip.min.js": ((exports, module) => {
	/*!
	
	JSZip v3.10.2 - A JavaScript class for generating and reading zip files
	<http://stuartk.com/jszip>
	
	(c) 2009-2016 Stuart Knightley <stuart [at] stuartk.com>
	Dual licenced under the MIT license or GPLv3. See https://raw.github.com/Stuk/jszip/main/LICENSE.markdown.
	
	JSZip uses the library pako released under the MIT license :
	https://github.com/nodeca/pako/blob/main/LICENSE
	*/
	(function(e) {
		if ("object" == typeof exports && "undefined" != typeof module) module.exports = e();
		else if ("function" == typeof define && define.amd) define([], e);
		else ("undefined" != typeof window ? window : "undefined" != typeof global ? global : "undefined" != typeof self ? self : this).JSZip = e();
	})(function() {
		return function s(a, o, h) {
			function u(r, e$1) {
				if (!o[r]) {
					if (!a[r]) {
						var t = "function" == typeof require && require;
						if (!e$1 && t) return t(r, !0);
						if (l) return l(r, !0);
						var n = /* @__PURE__ */ new Error("Cannot find module '" + r + "'");
						throw n.code = "MODULE_NOT_FOUND", n;
					}
					var i = o[r] = { exports: {} };
					a[r][0].call(i.exports, function(e$2) {
						var t$1 = a[r][1][e$2];
						return u(t$1 || e$2);
					}, i, i.exports, s, a, o, h);
				}
				return o[r].exports;
			}
			for (var l = "function" == typeof require && require, e = 0; e < h.length; e++) u(h[e]);
			return u;
		}({
			1: [function(e, t, r) {
				var d = e("./utils"), c = e("./support"), p = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
				r.encode = function(e$1) {
					for (var t$1, r$1, n, i, s, a, o, h = [], u = 0, l = e$1.length, f = l, c$1 = "string" !== d.getTypeOf(e$1); u < e$1.length;) f = l - u, n = c$1 ? (t$1 = e$1[u++], r$1 = u < l ? e$1[u++] : 0, u < l ? e$1[u++] : 0) : (t$1 = e$1.charCodeAt(u++), r$1 = u < l ? e$1.charCodeAt(u++) : 0, u < l ? e$1.charCodeAt(u++) : 0), i = t$1 >> 2, s = (3 & t$1) << 4 | r$1 >> 4, a = 1 < f ? (15 & r$1) << 2 | n >> 6 : 64, o = 2 < f ? 63 & n : 64, h.push(p.charAt(i) + p.charAt(s) + p.charAt(a) + p.charAt(o));
					return h.join("");
				}, r.decode = function(e$1) {
					var t$1, r$1, n, i, s, a, o = 0, h = 0, u = "data:";
					if (e$1.substr(0, u.length) === u) throw new Error("Invalid base64 input, it looks like a data url.");
					var l, f = 3 * (e$1 = e$1.replace(/[^A-Za-z0-9+/=]/g, "")).length / 4;
					if (e$1.charAt(e$1.length - 1) === p.charAt(64) && f--, e$1.charAt(e$1.length - 2) === p.charAt(64) && f--, f % 1 != 0) throw new Error("Invalid base64 input, bad content length.");
					for (l = c.uint8array ? new Uint8Array(0 | f) : new Array(0 | f); o < e$1.length;) t$1 = p.indexOf(e$1.charAt(o++)) << 2 | (i = p.indexOf(e$1.charAt(o++))) >> 4, r$1 = (15 & i) << 4 | (s = p.indexOf(e$1.charAt(o++))) >> 2, n = (3 & s) << 6 | (a = p.indexOf(e$1.charAt(o++))), l[h++] = t$1, 64 !== s && (l[h++] = r$1), 64 !== a && (l[h++] = n);
					return l;
				};
			}, {
				"./support": 30,
				"./utils": 32
			}],
			2: [function(e, t, r) {
				var n = e("./external"), i = e("./stream/DataWorker"), s = e("./stream/Crc32Probe"), a = e("./stream/DataLengthProbe");
				function o(e$1, t$1, r$1, n$1, i$1) {
					this.compressedSize = e$1, this.uncompressedSize = t$1, this.crc32 = r$1, this.compression = n$1, this.compressedContent = i$1;
				}
				o.prototype = {
					getContentWorker: function() {
						var e$1 = new i(n.Promise.resolve(this.compressedContent)).pipe(this.compression.uncompressWorker()).pipe(new a("data_length")), t$1 = this;
						return e$1.on("end", function() {
							if (this.streamInfo.data_length !== t$1.uncompressedSize) throw new Error("Bug : uncompressed data size mismatch");
						}), e$1;
					},
					getCompressedWorker: function() {
						return new i(n.Promise.resolve(this.compressedContent)).withStreamInfo("compressedSize", this.compressedSize).withStreamInfo("uncompressedSize", this.uncompressedSize).withStreamInfo("crc32", this.crc32).withStreamInfo("compression", this.compression);
					}
				}, o.createWorkerFrom = function(e$1, t$1, r$1) {
					return e$1.pipe(new s()).pipe(new a("uncompressedSize")).pipe(t$1.compressWorker(r$1)).pipe(new a("compressedSize")).withStreamInfo("compression", t$1);
				}, t.exports = o;
			}, {
				"./external": 6,
				"./stream/Crc32Probe": 25,
				"./stream/DataLengthProbe": 26,
				"./stream/DataWorker": 27
			}],
			3: [function(e, t, r) {
				var n = e("./stream/GenericWorker");
				r.STORE = {
					magic: "\0\0",
					compressWorker: function() {
						return new n("STORE compression");
					},
					uncompressWorker: function() {
						return new n("STORE decompression");
					}
				}, r.DEFLATE = e("./flate");
			}, {
				"./flate": 7,
				"./stream/GenericWorker": 28
			}],
			4: [function(e, t, r) {
				var n = e("./utils");
				var o = function() {
					for (var e$1, t$1 = [], r$1 = 0; r$1 < 256; r$1++) {
						e$1 = r$1;
						for (var n$1 = 0; n$1 < 8; n$1++) e$1 = 1 & e$1 ? 3988292384 ^ e$1 >>> 1 : e$1 >>> 1;
						t$1[r$1] = e$1;
					}
					return t$1;
				}();
				t.exports = function(e$1, t$1) {
					return void 0 !== e$1 && e$1.length ? "string" !== n.getTypeOf(e$1) ? function(e$2, t$2, r$1, n$1) {
						var i = o, s = n$1 + r$1;
						e$2 ^= -1;
						for (var a = n$1; a < s; a++) e$2 = e$2 >>> 8 ^ i[255 & (e$2 ^ t$2[a])];
						return -1 ^ e$2;
					}(0 | t$1, e$1, e$1.length, 0) : function(e$2, t$2, r$1, n$1) {
						var i = o, s = n$1 + r$1;
						e$2 ^= -1;
						for (var a = n$1; a < s; a++) e$2 = e$2 >>> 8 ^ i[255 & (e$2 ^ t$2.charCodeAt(a))];
						return -1 ^ e$2;
					}(0 | t$1, e$1, e$1.length, 0) : 0;
				};
			}, { "./utils": 32 }],
			5: [function(e, t, r) {
				r.base64 = !1, r.binary = !1, r.dir = !1, r.createFolders = !0, r.date = null, r.compression = null, r.compressionOptions = null, r.comment = null, r.unixPermissions = null, r.dosPermissions = null;
			}, {}],
			6: [function(e, t, r) {
				var n = null;
				n = "undefined" != typeof Promise ? Promise : e("lie"), t.exports = { Promise: n };
			}, { lie: 37 }],
			7: [function(e, t, r) {
				var n = "undefined" != typeof Uint8Array && "undefined" != typeof Uint16Array && "undefined" != typeof Uint32Array, i = e("pako"), s = e("./utils"), a = e("./stream/GenericWorker"), o = n ? "uint8array" : "array";
				function h(e$1, t$1) {
					a.call(this, "FlateWorker/" + e$1), this._pako = null, this._pakoAction = e$1, this._pakoOptions = t$1, this.meta = {};
				}
				r.magic = "\b\0", s.inherits(h, a), h.prototype.processChunk = function(e$1) {
					this.meta = e$1.meta, null === this._pako && this._createPako(), this._pako.push(s.transformTo(o, e$1.data), !1);
				}, h.prototype.flush = function() {
					a.prototype.flush.call(this), null === this._pako && this._createPako(), this._pako.push([], !0);
				}, h.prototype.cleanUp = function() {
					a.prototype.cleanUp.call(this), this._pako = null;
				}, h.prototype._createPako = function() {
					this._pako = new i[this._pakoAction]({
						raw: !0,
						level: this._pakoOptions.level || -1
					});
					var t$1 = this;
					this._pako.onData = function(e$1) {
						t$1.push({
							data: e$1,
							meta: t$1.meta
						});
					};
				}, r.compressWorker = function(e$1) {
					return new h("Deflate", e$1);
				}, r.uncompressWorker = function() {
					return new h("Inflate", {});
				};
			}, {
				"./stream/GenericWorker": 28,
				"./utils": 32,
				pako: 38
			}],
			8: [function(e, t, r) {
				function A(e$1, t$1) {
					var r$1, n$1 = "";
					for (r$1 = 0; r$1 < t$1; r$1++) n$1 += String.fromCharCode(255 & e$1), e$1 >>>= 8;
					return n$1;
				}
				function n(e$1, t$1, r$1, n$1, i$1, s$1) {
					var a, o, h = e$1.file, u = e$1.compression, l = s$1 !== O.utf8encode, f = I.transformTo("string", s$1(h.name)), c = I.transformTo("string", O.utf8encode(h.name)), d = h.comment, p = I.transformTo("string", s$1(d)), m = I.transformTo("string", O.utf8encode(d)), _ = c.length !== h.name.length, g = m.length !== d.length, b = "", v = "", y = "", w = h.dir, k = h.date, x = {
						crc32: 0,
						compressedSize: 0,
						uncompressedSize: 0
					};
					t$1 && !r$1 || (x.crc32 = e$1.crc32, x.compressedSize = e$1.compressedSize, x.uncompressedSize = e$1.uncompressedSize);
					var S = 0;
					t$1 && (S |= 8), l || !_ && !g || (S |= 2048);
					var z = 0, C = 0;
					w && (z |= 16), "UNIX" === i$1 ? (C = 798, z |= function(e$2, t$2) {
						var r$2 = e$2;
						return e$2 || (r$2 = t$2 ? 16893 : 33204), (65535 & r$2) << 16;
					}(h.unixPermissions, w)) : (C = 20, z |= function(e$2) {
						return 63 & (e$2 || 0);
					}(h.dosPermissions)), a = k.getUTCHours(), a <<= 6, a |= k.getUTCMinutes(), a <<= 5, a |= k.getUTCSeconds() / 2, o = k.getUTCFullYear() - 1980, o <<= 4, o |= k.getUTCMonth() + 1, o <<= 5, o |= k.getUTCDate(), _ && (v = A(1, 1) + A(B(f), 4) + c, b += "up" + A(v.length, 2) + v), g && (y = A(1, 1) + A(B(p), 4) + m, b += "uc" + A(y.length, 2) + y);
					var E = "";
					return E += "\n\0", E += A(S, 2), E += u.magic, E += A(a, 2), E += A(o, 2), E += A(x.crc32, 4), E += A(x.compressedSize, 4), E += A(x.uncompressedSize, 4), E += A(f.length, 2), E += A(b.length, 2), {
						fileRecord: R.LOCAL_FILE_HEADER + E + f + b,
						dirRecord: R.CENTRAL_FILE_HEADER + A(C, 2) + E + A(p.length, 2) + "\0\0\0\0" + A(z, 4) + A(n$1, 4) + f + b + p
					};
				}
				var I = e("../utils"), i = e("../stream/GenericWorker"), O = e("../utf8"), B = e("../crc32"), R = e("../signature");
				function s(e$1, t$1, r$1, n$1) {
					i.call(this, "ZipFileWorker"), this.bytesWritten = 0, this.zipComment = t$1, this.zipPlatform = r$1, this.encodeFileName = n$1, this.streamFiles = e$1, this.accumulate = !1, this.contentBuffer = [], this.dirRecords = [], this.currentSourceOffset = 0, this.entriesCount = 0, this.currentFile = null, this._sources = [];
				}
				I.inherits(s, i), s.prototype.push = function(e$1) {
					var t$1 = e$1.meta.percent || 0, r$1 = this.entriesCount, n$1 = this._sources.length;
					this.accumulate ? this.contentBuffer.push(e$1) : (this.bytesWritten += e$1.data.length, i.prototype.push.call(this, {
						data: e$1.data,
						meta: {
							currentFile: this.currentFile,
							percent: r$1 ? (t$1 + 100 * (r$1 - n$1 - 1)) / r$1 : 100
						}
					}));
				}, s.prototype.openedSource = function(e$1) {
					this.currentSourceOffset = this.bytesWritten, this.currentFile = e$1.file.name;
					var t$1 = this.streamFiles && !e$1.file.dir;
					if (t$1) {
						var r$1 = n(e$1, t$1, !1, this.currentSourceOffset, this.zipPlatform, this.encodeFileName);
						this.push({
							data: r$1.fileRecord,
							meta: { percent: 0 }
						});
					} else this.accumulate = !0;
				}, s.prototype.closedSource = function(e$1) {
					this.accumulate = !1;
					var t$1 = this.streamFiles && !e$1.file.dir, r$1 = n(e$1, t$1, !0, this.currentSourceOffset, this.zipPlatform, this.encodeFileName);
					if (this.dirRecords.push(r$1.dirRecord), t$1) this.push({
						data: function(e$2) {
							return R.DATA_DESCRIPTOR + A(e$2.crc32, 4) + A(e$2.compressedSize, 4) + A(e$2.uncompressedSize, 4);
						}(e$1),
						meta: { percent: 100 }
					});
					else for (this.push({
						data: r$1.fileRecord,
						meta: { percent: 0 }
					}); this.contentBuffer.length;) this.push(this.contentBuffer.shift());
					this.currentFile = null;
				}, s.prototype.flush = function() {
					for (var e$1 = this.bytesWritten, t$1 = 0; t$1 < this.dirRecords.length; t$1++) this.push({
						data: this.dirRecords[t$1],
						meta: { percent: 100 }
					});
					var r$1 = this.bytesWritten - e$1, n$1 = function(e$2, t$2, r$2, n$2, i$1) {
						var s$1 = I.transformTo("string", i$1(n$2));
						return R.CENTRAL_DIRECTORY_END + "\0\0\0\0" + A(e$2, 2) + A(e$2, 2) + A(t$2, 4) + A(r$2, 4) + A(s$1.length, 2) + s$1;
					}(this.dirRecords.length, r$1, e$1, this.zipComment, this.encodeFileName);
					this.push({
						data: n$1,
						meta: { percent: 100 }
					});
				}, s.prototype.prepareNextSource = function() {
					this.previous = this._sources.shift(), this.openedSource(this.previous.streamInfo), this.isPaused ? this.previous.pause() : this.previous.resume();
				}, s.prototype.registerPrevious = function(e$1) {
					this._sources.push(e$1);
					var t$1 = this;
					return e$1.on("data", function(e$2) {
						t$1.processChunk(e$2);
					}), e$1.on("end", function() {
						t$1.closedSource(t$1.previous.streamInfo), t$1._sources.length ? t$1.prepareNextSource() : t$1.end();
					}), e$1.on("error", function(e$2) {
						t$1.error(e$2);
					}), this;
				}, s.prototype.resume = function() {
					return !!i.prototype.resume.call(this) && (!this.previous && this._sources.length ? (this.prepareNextSource(), !0) : this.previous || this._sources.length || this.generatedError ? void 0 : (this.end(), !0));
				}, s.prototype.error = function(e$1) {
					var t$1 = this._sources;
					if (!i.prototype.error.call(this, e$1)) return !1;
					for (var r$1 = 0; r$1 < t$1.length; r$1++) try {
						t$1[r$1].error(e$1);
					} catch (e$2) {}
					return !0;
				}, s.prototype.lock = function() {
					i.prototype.lock.call(this);
					for (var e$1 = this._sources, t$1 = 0; t$1 < e$1.length; t$1++) e$1[t$1].lock();
				}, t.exports = s;
			}, {
				"../crc32": 4,
				"../signature": 23,
				"../stream/GenericWorker": 28,
				"../utf8": 31,
				"../utils": 32
			}],
			9: [function(e, t, r) {
				var u = e("../compressions"), n = e("./ZipFileWorker");
				r.generateWorker = function(e$1, a, t$1) {
					var o = new n(a.streamFiles, t$1, a.platform, a.encodeFileName), h = 0;
					try {
						e$1.forEach(function(e$2, t$2) {
							h++;
							var r$1 = function(e$3, t$3) {
								var r$2 = e$3 || t$3, n$2 = u[r$2];
								if (!n$2) throw new Error(r$2 + " is not a valid compression method !");
								return n$2;
							}(t$2.options.compression, a.compression), n$1 = t$2.options.compressionOptions || a.compressionOptions || {}, i = t$2.dir, s = t$2.date;
							t$2._compressWorker(r$1, n$1).withStreamInfo("file", {
								name: e$2,
								dir: i,
								date: s,
								comment: t$2.comment || "",
								unixPermissions: t$2.unixPermissions,
								dosPermissions: t$2.dosPermissions
							}).pipe(o);
						}), o.entriesCount = h;
					} catch (e$2) {
						o.error(e$2);
					}
					return o;
				};
			}, {
				"../compressions": 3,
				"./ZipFileWorker": 8
			}],
			10: [function(e, t, r) {
				function n() {
					if (!(this instanceof n)) return new n();
					if (arguments.length) throw new Error("The constructor with parameters has been removed in JSZip 3.0, please check the upgrade guide.");
					this.files = Object.create(null), this.comment = null, this.root = "", this.clone = function() {
						var e$1 = new n();
						for (var t$1 in this) "function" != typeof this[t$1] && (e$1[t$1] = this[t$1]);
						return e$1;
					};
				}
				(n.prototype = e("./object")).loadAsync = e("./load"), n.support = e("./support"), n.defaults = e("./defaults"), n.version = "3.10.2", n.loadAsync = function(e$1, t$1) {
					return new n().loadAsync(e$1, t$1);
				}, n.external = e("./external"), t.exports = n;
			}, {
				"./defaults": 5,
				"./external": 6,
				"./load": 11,
				"./object": 15,
				"./support": 30
			}],
			11: [function(e, t, r) {
				var u = e("./utils"), i = e("./external"), n = e("./utf8"), s = e("./zipEntries"), a = e("./stream/Crc32Probe"), l = e("./nodejsUtils");
				function f(n$1) {
					return new i.Promise(function(e$1, t$1) {
						var r$1 = n$1.decompressed.getContentWorker().pipe(new a());
						r$1.on("error", function(e$2) {
							t$1(e$2);
						}).on("end", function() {
							r$1.streamInfo.crc32 !== n$1.decompressed.crc32 ? t$1(/* @__PURE__ */ new Error("Corrupted zip : CRC32 mismatch")) : e$1();
						}).resume();
					});
				}
				t.exports = function(e$1, o) {
					var h = this;
					return o = u.extend(o || {}, {
						base64: !1,
						checkCRC32: !1,
						optimizedBinaryString: !1,
						createFolders: !1,
						decodeFileName: n.utf8decode
					}), l.isNode && l.isStream(e$1) ? i.Promise.reject(/* @__PURE__ */ new Error("JSZip can't accept a stream when loading a zip file.")) : u.prepareContent("the loaded zip file", e$1, !0, o.optimizedBinaryString, o.base64).then(function(e$2) {
						var t$1 = new s(o);
						return t$1.load(e$2), t$1;
					}).then(function(e$2) {
						var t$1 = [i.Promise.resolve(e$2)], r$1 = e$2.files;
						if (o.checkCRC32) for (var n$1 = 0; n$1 < r$1.length; n$1++) t$1.push(f(r$1[n$1]));
						return i.Promise.all(t$1);
					}).then(function(e$2) {
						for (var t$1 = e$2.shift(), r$1 = t$1.files, n$1 = 0; n$1 < r$1.length; n$1++) {
							var i$1 = r$1[n$1], s$1 = i$1.fileNameStr, a$1 = u.resolve(i$1.fileNameStr);
							h.file(a$1, i$1.decompressed, {
								binary: !0,
								optimizedBinaryString: !0,
								date: i$1.date,
								dir: i$1.dir,
								comment: i$1.fileCommentStr.length ? i$1.fileCommentStr : null,
								unixPermissions: i$1.unixPermissions,
								dosPermissions: i$1.dosPermissions,
								createFolders: o.createFolders
							}), i$1.dir || (h.file(a$1).unsafeOriginalName = s$1);
						}
						return t$1.zipComment.length && (h.comment = t$1.zipComment), h;
					});
				};
			}, {
				"./external": 6,
				"./nodejsUtils": 14,
				"./stream/Crc32Probe": 25,
				"./utf8": 31,
				"./utils": 32,
				"./zipEntries": 33
			}],
			12: [function(e, t, r) {
				var n = e("../utils"), i = e("../stream/GenericWorker");
				function s(e$1, t$1) {
					i.call(this, "Nodejs stream input adapter for " + e$1), this._upstreamEnded = !1, this._bindStream(t$1);
				}
				n.inherits(s, i), s.prototype._bindStream = function(e$1) {
					var t$1 = this;
					(this._stream = e$1).pause(), e$1.on("data", function(e$2) {
						t$1.push({
							data: e$2,
							meta: { percent: 0 }
						});
					}).on("error", function(e$2) {
						t$1.isPaused ? this.generatedError = e$2 : t$1.error(e$2);
					}).on("end", function() {
						t$1.isPaused ? t$1._upstreamEnded = !0 : t$1.end();
					});
				}, s.prototype.pause = function() {
					return !!i.prototype.pause.call(this) && (this._stream.pause(), !0);
				}, s.prototype.resume = function() {
					return !!i.prototype.resume.call(this) && (this._upstreamEnded ? this.end() : this._stream.resume(), !0);
				}, t.exports = s;
			}, {
				"../stream/GenericWorker": 28,
				"../utils": 32
			}],
			13: [function(e, t, r) {
				var i = e("readable-stream").Readable;
				function n(e$1, t$1, r$1) {
					i.call(this, t$1), this._helper = e$1;
					var n$1 = this;
					e$1.on("data", function(e$2, t$2) {
						n$1.push(e$2) || n$1._helper.pause(), r$1 && r$1(t$2);
					}).on("error", function(e$2) {
						n$1.emit("error", e$2);
					}).on("end", function() {
						n$1.push(null);
					});
				}
				e("../utils").inherits(n, i), n.prototype._read = function() {
					this._helper.resume();
				}, t.exports = n;
			}, {
				"../utils": 32,
				"readable-stream": 16
			}],
			14: [function(e, t, r) {
				t.exports = {
					isNode: "undefined" != typeof Buffer,
					newBufferFrom: function(e$1, t$1) {
						if (Buffer.from && Buffer.from !== Uint8Array.from) return Buffer.from(e$1, t$1);
						if ("number" == typeof e$1) throw new Error("The \"data\" argument must not be a number");
						return new Buffer(e$1, t$1);
					},
					allocBuffer: function(e$1) {
						if (Buffer.alloc) return Buffer.alloc(e$1);
						var t$1 = new Buffer(e$1);
						return t$1.fill(0), t$1;
					},
					isBuffer: function(e$1) {
						return Buffer.isBuffer(e$1);
					},
					isStream: function(e$1) {
						return e$1 && "function" == typeof e$1.on && "function" == typeof e$1.pause && "function" == typeof e$1.resume;
					}
				};
			}, {}],
			15: [function(e, t, r) {
				function s(e$1, t$1, r$1) {
					var n, i$1 = u.getTypeOf(t$1), s$1 = u.extend(r$1 || {}, f);
					s$1.date = s$1.date || /* @__PURE__ */ new Date(), null !== s$1.compression && (s$1.compression = s$1.compression.toUpperCase()), "string" == typeof s$1.unixPermissions && (s$1.unixPermissions = parseInt(s$1.unixPermissions, 8)), s$1.unixPermissions && 16384 & s$1.unixPermissions && (s$1.dir = !0), s$1.dosPermissions && 16 & s$1.dosPermissions && (s$1.dir = !0), s$1.dir && (e$1 = g(e$1)), s$1.createFolders && (n = _(e$1)) && b.call(this, n, !0);
					var a$1 = "string" === i$1 && !1 === s$1.binary && !1 === s$1.base64;
					r$1 && void 0 !== r$1.binary || (s$1.binary = !a$1), (t$1 instanceof c && 0 === t$1.uncompressedSize || s$1.dir || !t$1 || 0 === t$1.length) && (s$1.base64 = !1, s$1.binary = !0, t$1 = "", s$1.compression = "STORE", i$1 = "string");
					var o$1 = null;
					o$1 = t$1 instanceof c || t$1 instanceof l ? t$1 : p.isNode && p.isStream(t$1) ? new m(e$1, t$1) : u.prepareContent(e$1, t$1, s$1.binary, s$1.optimizedBinaryString, s$1.base64);
					var h$1 = new d(e$1, o$1, s$1);
					this.files[e$1] = h$1;
				}
				var i = e("./utf8"), u = e("./utils"), l = e("./stream/GenericWorker"), a = e("./stream/StreamHelper"), f = e("./defaults"), c = e("./compressedObject"), d = e("./zipObject"), o = e("./generate"), p = e("./nodejsUtils"), m = e("./nodejs/NodejsStreamInputAdapter"), _ = function(e$1) {
					"/" === e$1.slice(-1) && (e$1 = e$1.substring(0, e$1.length - 1));
					var t$1 = e$1.lastIndexOf("/");
					return 0 < t$1 ? e$1.substring(0, t$1) : "";
				}, g = function(e$1) {
					return "/" !== e$1.slice(-1) && (e$1 += "/"), e$1;
				}, b = function(e$1, t$1) {
					return t$1 = void 0 !== t$1 ? t$1 : f.createFolders, e$1 = g(e$1), this.files[e$1] || s.call(this, e$1, null, {
						dir: !0,
						createFolders: t$1
					}), this.files[e$1];
				};
				function h(e$1) {
					return "[object RegExp]" === Object.prototype.toString.call(e$1);
				}
				t.exports = {
					load: function() {
						throw new Error("This method has been removed in JSZip 3.0, please check the upgrade guide.");
					},
					forEach: function(e$1) {
						var t$1, r$1, n;
						for (t$1 in this.files) n = this.files[t$1], (r$1 = t$1.slice(this.root.length, t$1.length)) && t$1.slice(0, this.root.length) === this.root && e$1(r$1, n);
					},
					filter: function(r$1) {
						var n = [];
						return this.forEach(function(e$1, t$1) {
							r$1(e$1, t$1) && n.push(t$1);
						}), n;
					},
					file: function(e$1, t$1, r$1) {
						if (1 !== arguments.length) return e$1 = this.root + e$1, s.call(this, e$1, t$1, r$1), this;
						if (h(e$1)) {
							var n = e$1;
							return this.filter(function(e$2, t$2) {
								return !t$2.dir && n.test(e$2);
							});
						}
						var i$1 = this.files[this.root + e$1];
						return i$1 && !i$1.dir ? i$1 : null;
					},
					folder: function(r$1) {
						if (!r$1) return this;
						if (h(r$1)) return this.filter(function(e$2, t$2) {
							return t$2.dir && r$1.test(e$2);
						});
						var e$1 = this.root + r$1, t$1 = b.call(this, e$1), n = this.clone();
						return n.root = t$1.name, n;
					},
					remove: function(r$1) {
						r$1 = this.root + r$1;
						var e$1 = this.files[r$1];
						if (e$1 || ("/" !== r$1.slice(-1) && (r$1 += "/"), e$1 = this.files[r$1]), e$1 && !e$1.dir) delete this.files[r$1];
						else for (var t$1 = this.filter(function(e$2, t$2) {
							return t$2.name.slice(0, r$1.length) === r$1;
						}), n = 0; n < t$1.length; n++) delete this.files[t$1[n].name];
						return this;
					},
					generate: function() {
						throw new Error("This method has been removed in JSZip 3.0, please check the upgrade guide.");
					},
					generateInternalStream: function(e$1) {
						var t$1, r$1 = {};
						try {
							if ((r$1 = u.extend(e$1 || {}, {
								streamFiles: !1,
								compression: "STORE",
								compressionOptions: null,
								type: "",
								platform: "DOS",
								comment: null,
								mimeType: "application/zip",
								encodeFileName: i.utf8encode
							})).type = r$1.type.toLowerCase(), r$1.compression = r$1.compression.toUpperCase(), "binarystring" === r$1.type && (r$1.type = "string"), !r$1.type) throw new Error("No output type specified.");
							u.checkSupport(r$1.type), "darwin" !== r$1.platform && "freebsd" !== r$1.platform && "linux" !== r$1.platform && "sunos" !== r$1.platform || (r$1.platform = "UNIX"), "win32" === r$1.platform && (r$1.platform = "DOS");
							var n = r$1.comment || this.comment || "";
							t$1 = o.generateWorker(this, r$1, n);
						} catch (e$2) {
							(t$1 = new l("error")).error(e$2);
						}
						return new a(t$1, r$1.type || "string", r$1.mimeType);
					},
					generateAsync: function(e$1, t$1) {
						return this.generateInternalStream(e$1).accumulate(t$1);
					},
					generateNodeStream: function(e$1, t$1) {
						return (e$1 = e$1 || {}).type || (e$1.type = "nodebuffer"), this.generateInternalStream(e$1).toNodejsStream(t$1);
					}
				};
			}, {
				"./compressedObject": 2,
				"./defaults": 5,
				"./generate": 9,
				"./nodejs/NodejsStreamInputAdapter": 12,
				"./nodejsUtils": 14,
				"./stream/GenericWorker": 28,
				"./stream/StreamHelper": 29,
				"./utf8": 31,
				"./utils": 32,
				"./zipObject": 35
			}],
			16: [function(e, t, r) {
				t.exports = e("stream");
			}, { stream: void 0 }],
			17: [function(e, t, r) {
				var n = e("./DataReader");
				function i(e$1) {
					n.call(this, e$1);
					for (var t$1 = 0; t$1 < this.data.length; t$1++) e$1[t$1] = 255 & e$1[t$1];
				}
				e("../utils").inherits(i, n), i.prototype.byteAt = function(e$1) {
					return this.data[this.zero + e$1];
				}, i.prototype.lastIndexOfSignature = function(e$1) {
					for (var t$1 = e$1.charCodeAt(0), r$1 = e$1.charCodeAt(1), n$1 = e$1.charCodeAt(2), i$1 = e$1.charCodeAt(3), s = this.length - 4; 0 <= s; --s) if (this.data[s] === t$1 && this.data[s + 1] === r$1 && this.data[s + 2] === n$1 && this.data[s + 3] === i$1) return s - this.zero;
					return -1;
				}, i.prototype.readAndCheckSignature = function(e$1) {
					var t$1 = e$1.charCodeAt(0), r$1 = e$1.charCodeAt(1), n$1 = e$1.charCodeAt(2), i$1 = e$1.charCodeAt(3), s = this.readData(4);
					return t$1 === s[0] && r$1 === s[1] && n$1 === s[2] && i$1 === s[3];
				}, i.prototype.readData = function(e$1) {
					if (this.checkOffset(e$1), 0 === e$1) return [];
					var t$1 = this.data.slice(this.zero + this.index, this.zero + this.index + e$1);
					return this.index += e$1, t$1;
				}, t.exports = i;
			}, {
				"../utils": 32,
				"./DataReader": 18
			}],
			18: [function(e, t, r) {
				var n = e("../utils");
				function i(e$1) {
					this.data = e$1, this.length = e$1.length, this.index = 0, this.zero = 0;
				}
				i.prototype = {
					checkOffset: function(e$1) {
						this.checkIndex(this.index + e$1);
					},
					checkIndex: function(e$1) {
						if (this.length < this.zero + e$1 || e$1 < 0) throw new Error("End of data reached (data length = " + this.length + ", asked index = " + e$1 + "). Corrupted zip ?");
					},
					setIndex: function(e$1) {
						this.checkIndex(e$1), this.index = e$1;
					},
					skip: function(e$1) {
						this.setIndex(this.index + e$1);
					},
					byteAt: function() {},
					readInt: function(e$1) {
						var t$1, r$1 = 0;
						for (this.checkOffset(e$1), t$1 = this.index + e$1 - 1; t$1 >= this.index; t$1--) r$1 = (r$1 << 8) + this.byteAt(t$1);
						return this.index += e$1, r$1;
					},
					readString: function(e$1) {
						return n.transformTo("string", this.readData(e$1));
					},
					readData: function() {},
					lastIndexOfSignature: function() {},
					readAndCheckSignature: function() {},
					readDate: function() {
						var e$1 = this.readInt(4);
						return new Date(Date.UTC(1980 + (e$1 >> 25 & 127), (e$1 >> 21 & 15) - 1, e$1 >> 16 & 31, e$1 >> 11 & 31, e$1 >> 5 & 63, (31 & e$1) << 1));
					}
				}, t.exports = i;
			}, { "../utils": 32 }],
			19: [function(e, t, r) {
				var n = e("./Uint8ArrayReader");
				function i(e$1) {
					n.call(this, e$1);
				}
				e("../utils").inherits(i, n), i.prototype.readData = function(e$1) {
					this.checkOffset(e$1);
					var t$1 = this.data.slice(this.zero + this.index, this.zero + this.index + e$1);
					return this.index += e$1, t$1;
				}, t.exports = i;
			}, {
				"../utils": 32,
				"./Uint8ArrayReader": 21
			}],
			20: [function(e, t, r) {
				var n = e("./DataReader");
				function i(e$1) {
					n.call(this, e$1);
				}
				e("../utils").inherits(i, n), i.prototype.byteAt = function(e$1) {
					return this.data.charCodeAt(this.zero + e$1);
				}, i.prototype.lastIndexOfSignature = function(e$1) {
					return this.data.lastIndexOf(e$1) - this.zero;
				}, i.prototype.readAndCheckSignature = function(e$1) {
					return e$1 === this.readData(4);
				}, i.prototype.readData = function(e$1) {
					this.checkOffset(e$1);
					var t$1 = this.data.slice(this.zero + this.index, this.zero + this.index + e$1);
					return this.index += e$1, t$1;
				}, t.exports = i;
			}, {
				"../utils": 32,
				"./DataReader": 18
			}],
			21: [function(e, t, r) {
				var n = e("./ArrayReader");
				function i(e$1) {
					n.call(this, e$1);
				}
				e("../utils").inherits(i, n), i.prototype.readData = function(e$1) {
					if (this.checkOffset(e$1), 0 === e$1) return new Uint8Array(0);
					var t$1 = this.data.subarray(this.zero + this.index, this.zero + this.index + e$1);
					return this.index += e$1, t$1;
				}, t.exports = i;
			}, {
				"../utils": 32,
				"./ArrayReader": 17
			}],
			22: [function(e, t, r) {
				var n = e("../utils"), i = e("../support"), s = e("./ArrayReader"), a = e("./StringReader"), o = e("./NodeBufferReader"), h = e("./Uint8ArrayReader");
				t.exports = function(e$1) {
					var t$1 = n.getTypeOf(e$1);
					return n.checkSupport(t$1), "string" !== t$1 || i.uint8array ? "nodebuffer" === t$1 ? new o(e$1) : i.uint8array ? new h(n.transformTo("uint8array", e$1)) : new s(n.transformTo("array", e$1)) : new a(e$1);
				};
			}, {
				"../support": 30,
				"../utils": 32,
				"./ArrayReader": 17,
				"./NodeBufferReader": 19,
				"./StringReader": 20,
				"./Uint8ArrayReader": 21
			}],
			23: [function(e, t, r) {
				r.LOCAL_FILE_HEADER = "PK", r.CENTRAL_FILE_HEADER = "PK", r.CENTRAL_DIRECTORY_END = "PK", r.ZIP64_CENTRAL_DIRECTORY_LOCATOR = "PK\x07", r.ZIP64_CENTRAL_DIRECTORY_END = "PK", r.DATA_DESCRIPTOR = "PK\x07\b";
			}, {}],
			24: [function(e, t, r) {
				var n = e("./GenericWorker"), i = e("../utils");
				function s(e$1) {
					n.call(this, "ConvertWorker to " + e$1), this.destType = e$1;
				}
				i.inherits(s, n), s.prototype.processChunk = function(e$1) {
					this.push({
						data: i.transformTo(this.destType, e$1.data),
						meta: e$1.meta
					});
				}, t.exports = s;
			}, {
				"../utils": 32,
				"./GenericWorker": 28
			}],
			25: [function(e, t, r) {
				var n = e("./GenericWorker"), i = e("../crc32");
				function s() {
					n.call(this, "Crc32Probe"), this.withStreamInfo("crc32", 0);
				}
				e("../utils").inherits(s, n), s.prototype.processChunk = function(e$1) {
					this.streamInfo.crc32 = i(e$1.data, this.streamInfo.crc32 || 0), this.push(e$1);
				}, t.exports = s;
			}, {
				"../crc32": 4,
				"../utils": 32,
				"./GenericWorker": 28
			}],
			26: [function(e, t, r) {
				var n = e("../utils"), i = e("./GenericWorker");
				function s(e$1) {
					i.call(this, "DataLengthProbe for " + e$1), this.propName = e$1, this.withStreamInfo(e$1, 0);
				}
				n.inherits(s, i), s.prototype.processChunk = function(e$1) {
					if (e$1) {
						var t$1 = this.streamInfo[this.propName] || 0;
						this.streamInfo[this.propName] = t$1 + e$1.data.length;
					}
					i.prototype.processChunk.call(this, e$1);
				}, t.exports = s;
			}, {
				"../utils": 32,
				"./GenericWorker": 28
			}],
			27: [function(e, t, r) {
				var n = e("../utils"), i = e("./GenericWorker");
				function s(e$1) {
					i.call(this, "DataWorker");
					var t$1 = this;
					this.dataIsReady = !1, this.index = 0, this.max = 0, this.data = null, this.type = "", this._tickScheduled = !1, e$1.then(function(e$2) {
						t$1.dataIsReady = !0, t$1.data = e$2, t$1.max = e$2 && e$2.length || 0, t$1.type = n.getTypeOf(e$2), t$1.isPaused || t$1._tickAndRepeat();
					}, function(e$2) {
						t$1.error(e$2);
					});
				}
				n.inherits(s, i), s.prototype.cleanUp = function() {
					i.prototype.cleanUp.call(this), this.data = null;
				}, s.prototype.resume = function() {
					return !!i.prototype.resume.call(this) && (!this._tickScheduled && this.dataIsReady && (this._tickScheduled = !0, n.delay(this._tickAndRepeat, [], this)), !0);
				}, s.prototype._tickAndRepeat = function() {
					this._tickScheduled = !1, this.isPaused || this.isFinished || (this._tick(), this.isFinished || (n.delay(this._tickAndRepeat, [], this), this._tickScheduled = !0));
				}, s.prototype._tick = function() {
					if (this.isPaused || this.isFinished) return !1;
					var e$1 = null, t$1 = Math.min(this.max, this.index + 16384);
					if (this.index >= this.max) return this.end();
					switch (this.type) {
						case "string":
							e$1 = this.data.substring(this.index, t$1);
							break;
						case "uint8array":
							e$1 = this.data.subarray(this.index, t$1);
							break;
						case "array":
						case "nodebuffer": e$1 = this.data.slice(this.index, t$1);
					}
					return this.index = t$1, this.push({
						data: e$1,
						meta: { percent: this.max ? this.index / this.max * 100 : 0 }
					});
				}, t.exports = s;
			}, {
				"../utils": 32,
				"./GenericWorker": 28
			}],
			28: [function(e, t, r) {
				function n(e$1) {
					this.name = e$1 || "default", this.streamInfo = {}, this.generatedError = null, this.extraStreamInfo = {}, this.isPaused = !0, this.isFinished = !1, this.isLocked = !1, this._listeners = {
						data: [],
						end: [],
						error: []
					}, this.previous = null;
				}
				n.prototype = {
					push: function(e$1) {
						this.emit("data", e$1);
					},
					end: function() {
						if (this.isFinished) return !1;
						this.flush();
						try {
							this.emit("end"), this.cleanUp(), this.isFinished = !0;
						} catch (e$1) {
							this.emit("error", e$1);
						}
						return !0;
					},
					error: function(e$1) {
						return !this.isFinished && (this.isPaused ? this.generatedError = e$1 : (this.isFinished = !0, this.emit("error", e$1), this.previous && this.previous.error(e$1), this.cleanUp()), !0);
					},
					on: function(e$1, t$1) {
						return this._listeners[e$1].push(t$1), this;
					},
					cleanUp: function() {
						this.streamInfo = this.generatedError = this.extraStreamInfo = null, this._listeners = [];
					},
					emit: function(e$1, t$1) {
						if (this._listeners[e$1]) for (var r$1 = 0; r$1 < this._listeners[e$1].length; r$1++) this._listeners[e$1][r$1].call(this, t$1);
					},
					pipe: function(e$1) {
						return e$1.registerPrevious(this);
					},
					registerPrevious: function(e$1) {
						if (this.isLocked) throw new Error("The stream '" + this + "' has already been used.");
						this.streamInfo = e$1.streamInfo, this.mergeStreamInfo(), this.previous = e$1;
						var t$1 = this;
						return e$1.on("data", function(e$2) {
							t$1.processChunk(e$2);
						}), e$1.on("end", function() {
							t$1.end();
						}), e$1.on("error", function(e$2) {
							t$1.error(e$2);
						}), this;
					},
					pause: function() {
						return !this.isPaused && !this.isFinished && (this.isPaused = !0, this.previous && this.previous.pause(), !0);
					},
					resume: function() {
						if (!this.isPaused || this.isFinished) return !1;
						var e$1 = this.isPaused = !1;
						return this.generatedError && (this.error(this.generatedError), e$1 = !0), this.previous && this.previous.resume(), !e$1;
					},
					flush: function() {},
					processChunk: function(e$1) {
						this.push(e$1);
					},
					withStreamInfo: function(e$1, t$1) {
						return this.extraStreamInfo[e$1] = t$1, this.mergeStreamInfo(), this;
					},
					mergeStreamInfo: function() {
						for (var e$1 in this.extraStreamInfo) Object.prototype.hasOwnProperty.call(this.extraStreamInfo, e$1) && (this.streamInfo[e$1] = this.extraStreamInfo[e$1]);
					},
					lock: function() {
						if (this.isLocked) throw new Error("The stream '" + this + "' has already been used.");
						this.isLocked = !0, this.previous && this.previous.lock();
					},
					toString: function() {
						var e$1 = "Worker " + this.name;
						return this.previous ? this.previous + " -> " + e$1 : e$1;
					}
				}, t.exports = n;
			}, {}],
			29: [function(e, t, r) {
				var h = e("../utils"), i = e("./ConvertWorker"), s = e("./GenericWorker"), u = e("../base64"), n = e("../support"), a = e("../external"), o = null;
				if (n.nodestream) try {
					o = e("../nodejs/NodejsStreamOutputAdapter");
				} catch (e$1) {}
				function l(e$1, o$1) {
					return new a.Promise(function(t$1, r$1) {
						var n$1 = [], i$1 = e$1._internalType, s$1 = e$1._outputType, a$1 = e$1._mimeType;
						e$1.on("data", function(e$2, t$2) {
							n$1.push(e$2), o$1 && o$1(t$2);
						}).on("error", function(e$2) {
							n$1 = [], r$1(e$2);
						}).on("end", function() {
							try {
								t$1(function(e$2, t$2, r$2) {
									switch (e$2) {
										case "blob": return h.newBlob(h.transformTo("arraybuffer", t$2), r$2);
										case "base64": return u.encode(t$2);
										default: return h.transformTo(e$2, t$2);
									}
								}(s$1, function(e$2, t$2) {
									var r$2, n$2 = 0, i$2 = null, s$2 = 0;
									for (r$2 = 0; r$2 < t$2.length; r$2++) s$2 += t$2[r$2].length;
									switch (e$2) {
										case "string": return t$2.join("");
										case "array": return Array.prototype.concat.apply([], t$2);
										case "uint8array":
											for (i$2 = new Uint8Array(s$2), r$2 = 0; r$2 < t$2.length; r$2++) i$2.set(t$2[r$2], n$2), n$2 += t$2[r$2].length;
											return i$2;
										case "nodebuffer": return Buffer.concat(t$2);
										default: throw new Error("concat : unsupported type '" + e$2 + "'");
									}
								}(i$1, n$1), a$1));
							} catch (e$2) {
								r$1(e$2);
							}
							n$1 = [];
						}).resume();
					});
				}
				function f(e$1, t$1, r$1) {
					var n$1 = t$1;
					switch (t$1) {
						case "blob":
						case "arraybuffer":
							n$1 = "uint8array";
							break;
						case "base64": n$1 = "string";
					}
					try {
						this._internalType = n$1, this._outputType = t$1, this._mimeType = r$1, h.checkSupport(n$1), this._worker = e$1.pipe(new i(n$1)), e$1.lock();
					} catch (e$2) {
						this._worker = new s("error"), this._worker.error(e$2);
					}
				}
				f.prototype = {
					accumulate: function(e$1) {
						return l(this, e$1);
					},
					on: function(e$1, t$1) {
						var r$1 = this;
						return "data" === e$1 ? this._worker.on(e$1, function(e$2) {
							t$1.call(r$1, e$2.data, e$2.meta);
						}) : this._worker.on(e$1, function() {
							h.delay(t$1, arguments, r$1);
						}), this;
					},
					resume: function() {
						return h.delay(this._worker.resume, [], this._worker), this;
					},
					pause: function() {
						return this._worker.pause(), this;
					},
					toNodejsStream: function(e$1) {
						if (h.checkSupport("nodestream"), "nodebuffer" !== this._outputType) throw new Error(this._outputType + " is not supported by this method");
						return new o(this, { objectMode: "nodebuffer" !== this._outputType }, e$1);
					}
				}, t.exports = f;
			}, {
				"../base64": 1,
				"../external": 6,
				"../nodejs/NodejsStreamOutputAdapter": 13,
				"../support": 30,
				"../utils": 32,
				"./ConvertWorker": 24,
				"./GenericWorker": 28
			}],
			30: [function(e, t, r) {
				if (r.base64 = !0, r.array = !0, r.string = !0, r.arraybuffer = "undefined" != typeof ArrayBuffer && "undefined" != typeof Uint8Array, r.nodebuffer = "undefined" != typeof Buffer, r.uint8array = "undefined" != typeof Uint8Array, "undefined" == typeof ArrayBuffer) r.blob = !1;
				else {
					var n = /* @__PURE__ */ new ArrayBuffer(0);
					try {
						r.blob = 0 === new Blob([n], { type: "application/zip" }).size;
					} catch (e$1) {
						try {
							var i = new (self.BlobBuilder || self.WebKitBlobBuilder || self.MozBlobBuilder || self.MSBlobBuilder)();
							i.append(n), r.blob = 0 === i.getBlob("application/zip").size;
						} catch (e$2) {
							r.blob = !1;
						}
					}
				}
				try {
					r.nodestream = !!e("readable-stream").Readable;
				} catch (e$1) {
					r.nodestream = !1;
				}
			}, { "readable-stream": 16 }],
			31: [function(e, t, s) {
				for (var o = e("./utils"), h = e("./support"), r = e("./nodejsUtils"), n = e("./stream/GenericWorker"), u = new Array(256), i = 0; i < 256; i++) u[i] = 252 <= i ? 6 : 248 <= i ? 5 : 240 <= i ? 4 : 224 <= i ? 3 : 192 <= i ? 2 : 1;
				u[254] = u[254] = 1;
				function a() {
					n.call(this, "utf-8 decode"), this.leftOver = null;
				}
				function l() {
					n.call(this, "utf-8 encode");
				}
				s.utf8encode = function(e$1) {
					return h.nodebuffer ? r.newBufferFrom(e$1, "utf-8") : function(e$2) {
						var t$1, r$1, n$1, i$1, s$1, a$1 = e$2.length, o$1 = 0;
						for (i$1 = 0; i$1 < a$1; i$1++) 55296 == (64512 & (r$1 = e$2.charCodeAt(i$1))) && i$1 + 1 < a$1 && 56320 == (64512 & (n$1 = e$2.charCodeAt(i$1 + 1))) && (r$1 = 65536 + (r$1 - 55296 << 10) + (n$1 - 56320), i$1++), o$1 += r$1 < 128 ? 1 : r$1 < 2048 ? 2 : r$1 < 65536 ? 3 : 4;
						for (t$1 = h.uint8array ? new Uint8Array(o$1) : new Array(o$1), i$1 = s$1 = 0; s$1 < o$1; i$1++) 55296 == (64512 & (r$1 = e$2.charCodeAt(i$1))) && i$1 + 1 < a$1 && 56320 == (64512 & (n$1 = e$2.charCodeAt(i$1 + 1))) && (r$1 = 65536 + (r$1 - 55296 << 10) + (n$1 - 56320), i$1++), r$1 < 128 ? t$1[s$1++] = r$1 : (r$1 < 2048 ? t$1[s$1++] = 192 | r$1 >>> 6 : (r$1 < 65536 ? t$1[s$1++] = 224 | r$1 >>> 12 : (t$1[s$1++] = 240 | r$1 >>> 18, t$1[s$1++] = 128 | r$1 >>> 12 & 63), t$1[s$1++] = 128 | r$1 >>> 6 & 63), t$1[s$1++] = 128 | 63 & r$1);
						return t$1;
					}(e$1);
				}, s.utf8decode = function(e$1) {
					return h.nodebuffer ? o.transformTo("nodebuffer", e$1).toString("utf-8") : function(e$2) {
						var t$1, r$1, n$1, i$1, s$1 = e$2.length, a$1 = new Array(2 * s$1);
						for (t$1 = r$1 = 0; t$1 < s$1;) if ((n$1 = e$2[t$1++]) < 128) a$1[r$1++] = n$1;
						else if (4 < (i$1 = u[n$1])) a$1[r$1++] = 65533, t$1 += i$1 - 1;
						else {
							for (n$1 &= 2 === i$1 ? 31 : 3 === i$1 ? 15 : 7; 1 < i$1 && t$1 < s$1;) n$1 = n$1 << 6 | 63 & e$2[t$1++], i$1--;
							1 < i$1 ? a$1[r$1++] = 65533 : n$1 < 65536 ? a$1[r$1++] = n$1 : (n$1 -= 65536, a$1[r$1++] = 55296 | n$1 >> 10 & 1023, a$1[r$1++] = 56320 | 1023 & n$1);
						}
						return a$1.length !== r$1 && (a$1.subarray ? a$1 = a$1.subarray(0, r$1) : a$1.length = r$1), o.applyFromCharCode(a$1);
					}(e$1 = o.transformTo(h.uint8array ? "uint8array" : "array", e$1));
				}, o.inherits(a, n), a.prototype.processChunk = function(e$1) {
					var t$1 = o.transformTo(h.uint8array ? "uint8array" : "array", e$1.data);
					if (this.leftOver && this.leftOver.length) {
						if (h.uint8array) {
							var r$1 = t$1;
							(t$1 = new Uint8Array(r$1.length + this.leftOver.length)).set(this.leftOver, 0), t$1.set(r$1, this.leftOver.length);
						} else t$1 = this.leftOver.concat(t$1);
						this.leftOver = null;
					}
					var n$1 = function(e$2, t$2) {
						var r$2;
						for ((t$2 = t$2 || e$2.length) > e$2.length && (t$2 = e$2.length), r$2 = t$2 - 1; 0 <= r$2 && 128 == (192 & e$2[r$2]);) r$2--;
						return r$2 < 0 ? t$2 : 0 === r$2 ? t$2 : r$2 + u[e$2[r$2]] > t$2 ? r$2 : t$2;
					}(t$1), i$1 = t$1;
					n$1 !== t$1.length && (h.uint8array ? (i$1 = t$1.subarray(0, n$1), this.leftOver = t$1.subarray(n$1, t$1.length)) : (i$1 = t$1.slice(0, n$1), this.leftOver = t$1.slice(n$1, t$1.length))), this.push({
						data: s.utf8decode(i$1),
						meta: e$1.meta
					});
				}, a.prototype.flush = function() {
					this.leftOver && this.leftOver.length && (this.push({
						data: s.utf8decode(this.leftOver),
						meta: {}
					}), this.leftOver = null);
				}, s.Utf8DecodeWorker = a, o.inherits(l, n), l.prototype.processChunk = function(e$1) {
					this.push({
						data: s.utf8encode(e$1.data),
						meta: e$1.meta
					});
				}, s.Utf8EncodeWorker = l;
			}, {
				"./nodejsUtils": 14,
				"./stream/GenericWorker": 28,
				"./support": 30,
				"./utils": 32
			}],
			32: [function(e, t, a) {
				var o = e("./support"), h = e("./base64"), r = e("./nodejsUtils"), u = e("./external");
				function n(e$1) {
					return e$1;
				}
				function l(e$1, t$1) {
					for (var r$1 = 0; r$1 < e$1.length; ++r$1) t$1[r$1] = 255 & e$1.charCodeAt(r$1);
					return t$1;
				}
				e("setimmediate"), a.newBlob = function(t$1, r$1) {
					a.checkSupport("blob");
					try {
						return new Blob([t$1], { type: r$1 });
					} catch (e$1) {
						try {
							var n$1 = new (self.BlobBuilder || self.WebKitBlobBuilder || self.MozBlobBuilder || self.MSBlobBuilder)();
							return n$1.append(t$1), n$1.getBlob(r$1);
						} catch (e$2) {
							throw new Error("Bug : can't construct the Blob.");
						}
					}
				};
				var i = {
					stringifyByChunk: function(e$1, t$1, r$1) {
						var n$1 = [], i$1 = 0, s$1 = e$1.length;
						if (s$1 <= r$1) return String.fromCharCode.apply(null, e$1);
						for (; i$1 < s$1;) "array" === t$1 || "nodebuffer" === t$1 ? n$1.push(String.fromCharCode.apply(null, e$1.slice(i$1, Math.min(i$1 + r$1, s$1)))) : n$1.push(String.fromCharCode.apply(null, e$1.subarray(i$1, Math.min(i$1 + r$1, s$1)))), i$1 += r$1;
						return n$1.join("");
					},
					stringifyByChar: function(e$1) {
						for (var t$1 = "", r$1 = 0; r$1 < e$1.length; r$1++) t$1 += String.fromCharCode(e$1[r$1]);
						return t$1;
					},
					applyCanBeUsed: {
						uint8array: function() {
							try {
								return o.uint8array && 1 === String.fromCharCode.apply(null, new Uint8Array(1)).length;
							} catch (e$1) {
								return !1;
							}
						}(),
						nodebuffer: function() {
							try {
								return o.nodebuffer && 1 === String.fromCharCode.apply(null, r.allocBuffer(1)).length;
							} catch (e$1) {
								return !1;
							}
						}()
					}
				};
				function s(e$1) {
					var t$1 = 65536, r$1 = a.getTypeOf(e$1), n$1 = !0;
					if ("uint8array" === r$1 ? n$1 = i.applyCanBeUsed.uint8array : "nodebuffer" === r$1 && (n$1 = i.applyCanBeUsed.nodebuffer), n$1) for (; 1 < t$1;) try {
						return i.stringifyByChunk(e$1, r$1, t$1);
					} catch (e$2) {
						t$1 = Math.floor(t$1 / 2);
					}
					return i.stringifyByChar(e$1);
				}
				function f(e$1, t$1) {
					for (var r$1 = 0; r$1 < e$1.length; r$1++) t$1[r$1] = e$1[r$1];
					return t$1;
				}
				a.applyFromCharCode = s;
				var c = {};
				c.string = {
					string: n,
					array: function(e$1) {
						return l(e$1, new Array(e$1.length));
					},
					arraybuffer: function(e$1) {
						return c.string.uint8array(e$1).buffer;
					},
					uint8array: function(e$1) {
						return l(e$1, new Uint8Array(e$1.length));
					},
					nodebuffer: function(e$1) {
						return l(e$1, r.allocBuffer(e$1.length));
					}
				}, c.array = {
					string: s,
					array: n,
					arraybuffer: function(e$1) {
						return new Uint8Array(e$1).buffer;
					},
					uint8array: function(e$1) {
						return new Uint8Array(e$1);
					},
					nodebuffer: function(e$1) {
						return r.newBufferFrom(e$1);
					}
				}, c.arraybuffer = {
					string: function(e$1) {
						return s(new Uint8Array(e$1));
					},
					array: function(e$1) {
						return f(new Uint8Array(e$1), new Array(e$1.byteLength));
					},
					arraybuffer: n,
					uint8array: function(e$1) {
						return new Uint8Array(e$1);
					},
					nodebuffer: function(e$1) {
						return r.newBufferFrom(new Uint8Array(e$1));
					}
				}, c.uint8array = {
					string: s,
					array: function(e$1) {
						return f(e$1, new Array(e$1.length));
					},
					arraybuffer: function(e$1) {
						return e$1.buffer;
					},
					uint8array: n,
					nodebuffer: function(e$1) {
						return r.newBufferFrom(e$1);
					}
				}, c.nodebuffer = {
					string: s,
					array: function(e$1) {
						return f(e$1, new Array(e$1.length));
					},
					arraybuffer: function(e$1) {
						return c.nodebuffer.uint8array(e$1).buffer;
					},
					uint8array: function(e$1) {
						return f(e$1, new Uint8Array(e$1.length));
					},
					nodebuffer: n
				}, a.transformTo = function(e$1, t$1) {
					if (t$1 = t$1 || "", !e$1) return t$1;
					a.checkSupport(e$1);
					return c[a.getTypeOf(t$1)][e$1](t$1);
				}, a.resolve = function(e$1) {
					for (var t$1 = e$1.split("/"), r$1 = [], n$1 = 0; n$1 < t$1.length; n$1++) {
						var i$1 = t$1[n$1];
						"." === i$1 || "" === i$1 && 0 !== n$1 && n$1 !== t$1.length - 1 || (".." === i$1 ? r$1.pop() : r$1.push(i$1));
					}
					return r$1.join("/");
				}, a.getTypeOf = function(e$1) {
					if ("string" == typeof e$1) return "string";
					var t$1 = Object.prototype.toString.call(e$1);
					return "[object Array]" === t$1 ? "array" : o.nodebuffer && r.isBuffer(e$1) ? "nodebuffer" : o.uint8array && "[object Uint8Array]" === t$1 ? "uint8array" : o.arraybuffer && "[object ArrayBuffer]" === t$1 ? "arraybuffer" : void 0;
				}, a.checkSupport = function(e$1) {
					if (!o[e$1.toLowerCase()]) throw new Error(e$1 + " is not supported by this platform");
				}, a.MAX_VALUE_16BITS = 65535, a.MAX_VALUE_32BITS = -1, a.pretty = function(e$1) {
					var t$1, r$1, n$1 = "";
					for (r$1 = 0; r$1 < (e$1 || "").length; r$1++) n$1 += "\\x" + ((t$1 = e$1.charCodeAt(r$1)) < 16 ? "0" : "") + t$1.toString(16).toUpperCase();
					return n$1;
				}, a.delay = function(e$1, t$1, r$1) {
					setImmediate(function() {
						e$1.apply(r$1 || null, t$1 || []);
					});
				}, a.inherits = function(e$1, t$1) {
					function r$1() {}
					r$1.prototype = t$1.prototype, e$1.prototype = new r$1();
				}, a.extend = function() {
					var e$1, t$1, r$1 = {};
					for (e$1 = 0; e$1 < arguments.length; e$1++) for (t$1 in arguments[e$1]) Object.prototype.hasOwnProperty.call(arguments[e$1], t$1) && void 0 === r$1[t$1] && (r$1[t$1] = arguments[e$1][t$1]);
					return r$1;
				}, a.prepareContent = function(r$1, e$1, n$1, i$1, s$1) {
					return u.Promise.resolve(e$1).then(function(n$2) {
						return o.blob && (n$2 instanceof Blob || -1 !== ["[object File]", "[object Blob]"].indexOf(Object.prototype.toString.call(n$2))) ? void 0 !== Blob.prototype.arrayBuffer ? n$2.arrayBuffer() : "undefined" != typeof FileReader ? new u.Promise(function(t$1, r$2) {
							var e$2 = new FileReader();
							e$2.onload = function(e$3) {
								t$1(e$3.target.result);
							}, e$2.onerror = function(e$3) {
								r$2(e$3.target.error);
							}, e$2.readAsArrayBuffer(n$2);
						}) : u.Promise.reject(/* @__PURE__ */ new Error(r$1 + " is a Blob, but we have no way of reading it.")) : n$2;
					}).then(function(e$2) {
						var t$1 = a.getTypeOf(e$2);
						return t$1 ? ("arraybuffer" === t$1 ? e$2 = a.transformTo("uint8array", e$2) : "string" === t$1 && (s$1 ? e$2 = h.decode(e$2) : n$1 && !0 !== i$1 && (e$2 = function(e$3) {
							return l(e$3, o.uint8array ? new Uint8Array(e$3.length) : new Array(e$3.length));
						}(e$2))), e$2) : u.Promise.reject(/* @__PURE__ */ new Error("Can't read the data of '" + r$1 + "'. Is it in a supported JavaScript type (String, Blob, ArrayBuffer, etc) ?"));
					});
				};
			}, {
				"./base64": 1,
				"./external": 6,
				"./nodejsUtils": 14,
				"./support": 30,
				setimmediate: 54
			}],
			33: [function(e, t, r) {
				var n = e("./reader/readerFor"), i = e("./utils"), s = e("./signature"), a = e("./zipEntry"), o = e("./support");
				function h(e$1) {
					this.files = [], this.loadOptions = e$1;
				}
				h.prototype = {
					checkSignature: function(e$1) {
						if (!this.reader.readAndCheckSignature(e$1)) {
							this.reader.index -= 4;
							var t$1 = this.reader.readString(4);
							throw new Error("Corrupted zip or bug: unexpected signature (" + i.pretty(t$1) + ", expected " + i.pretty(e$1) + ")");
						}
					},
					isSignature: function(e$1, t$1) {
						var r$1 = this.reader.index;
						this.reader.setIndex(e$1);
						var n$1 = this.reader.readString(4) === t$1;
						return this.reader.setIndex(r$1), n$1;
					},
					readBlockEndOfCentral: function() {
						this.diskNumber = this.reader.readInt(2), this.diskWithCentralDirStart = this.reader.readInt(2), this.centralDirRecordsOnThisDisk = this.reader.readInt(2), this.centralDirRecords = this.reader.readInt(2), this.centralDirSize = this.reader.readInt(4), this.centralDirOffset = this.reader.readInt(4), this.zipCommentLength = this.reader.readInt(2);
						var e$1 = this.reader.readData(this.zipCommentLength), t$1 = o.uint8array ? "uint8array" : "array", r$1 = i.transformTo(t$1, e$1);
						this.zipComment = this.loadOptions.decodeFileName(r$1);
					},
					readBlockZip64EndOfCentral: function() {
						this.zip64EndOfCentralSize = this.reader.readInt(8), this.reader.skip(4), this.diskNumber = this.reader.readInt(4), this.diskWithCentralDirStart = this.reader.readInt(4), this.centralDirRecordsOnThisDisk = this.reader.readInt(8), this.centralDirRecords = this.reader.readInt(8), this.centralDirSize = this.reader.readInt(8), this.centralDirOffset = this.reader.readInt(8), this.zip64ExtensibleData = {};
						for (var e$1, t$1, r$1, n$1 = this.zip64EndOfCentralSize - 44; 0 < n$1;) e$1 = this.reader.readInt(2), t$1 = this.reader.readInt(4), r$1 = this.reader.readData(t$1), this.zip64ExtensibleData[e$1] = {
							id: e$1,
							length: t$1,
							value: r$1
						};
					},
					readBlockZip64EndOfCentralLocator: function() {
						if (this.diskWithZip64CentralDirStart = this.reader.readInt(4), this.relativeOffsetEndOfZip64CentralDir = this.reader.readInt(8), this.disksCount = this.reader.readInt(4), 1 < this.disksCount) throw new Error("Multi-volumes zip are not supported");
					},
					readLocalFiles: function() {
						var e$1, t$1;
						for (e$1 = 0; e$1 < this.files.length; e$1++) t$1 = this.files[e$1], this.reader.setIndex(t$1.localHeaderOffset), this.checkSignature(s.LOCAL_FILE_HEADER), t$1.readLocalPart(this.reader), t$1.handleUTF8(), t$1.processAttributes();
					},
					readCentralDir: function() {
						var e$1;
						for (this.reader.setIndex(this.centralDirOffset); this.reader.readAndCheckSignature(s.CENTRAL_FILE_HEADER);) (e$1 = new a({ zip64: this.zip64 }, this.loadOptions)).readCentralPart(this.reader), this.files.push(e$1);
						if (this.centralDirRecords !== this.files.length && 0 !== this.centralDirRecords && 0 === this.files.length) throw new Error("Corrupted zip or bug: expected " + this.centralDirRecords + " records in central dir, got " + this.files.length);
					},
					readEndOfCentral: function() {
						var e$1 = this.reader.lastIndexOfSignature(s.CENTRAL_DIRECTORY_END);
						if (e$1 < 0) throw !this.isSignature(0, s.LOCAL_FILE_HEADER) ? /* @__PURE__ */ new Error("Can't find end of central directory : is this a zip file ? If it is, see https://stuk.github.io/jszip/documentation/howto/read_zip.html") : /* @__PURE__ */ new Error("Corrupted zip: can't find end of central directory");
						this.reader.setIndex(e$1);
						var t$1 = e$1;
						if (this.checkSignature(s.CENTRAL_DIRECTORY_END), this.readBlockEndOfCentral(), this.diskNumber === i.MAX_VALUE_16BITS || this.diskWithCentralDirStart === i.MAX_VALUE_16BITS || this.centralDirRecordsOnThisDisk === i.MAX_VALUE_16BITS || this.centralDirRecords === i.MAX_VALUE_16BITS || this.centralDirSize === i.MAX_VALUE_32BITS || this.centralDirOffset === i.MAX_VALUE_32BITS) {
							if (this.zip64 = !0, (e$1 = this.reader.lastIndexOfSignature(s.ZIP64_CENTRAL_DIRECTORY_LOCATOR)) < 0) throw new Error("Corrupted zip: can't find the ZIP64 end of central directory locator");
							if (this.reader.setIndex(e$1), this.checkSignature(s.ZIP64_CENTRAL_DIRECTORY_LOCATOR), this.readBlockZip64EndOfCentralLocator(), !this.isSignature(this.relativeOffsetEndOfZip64CentralDir, s.ZIP64_CENTRAL_DIRECTORY_END) && (this.relativeOffsetEndOfZip64CentralDir = this.reader.lastIndexOfSignature(s.ZIP64_CENTRAL_DIRECTORY_END), this.relativeOffsetEndOfZip64CentralDir < 0)) throw new Error("Corrupted zip: can't find the ZIP64 end of central directory");
							this.reader.setIndex(this.relativeOffsetEndOfZip64CentralDir), this.checkSignature(s.ZIP64_CENTRAL_DIRECTORY_END), this.readBlockZip64EndOfCentral();
						}
						var r$1 = this.centralDirOffset + this.centralDirSize;
						this.zip64 && (r$1 += 20, r$1 += 12 + this.zip64EndOfCentralSize);
						var n$1 = t$1 - r$1;
						if (0 < n$1) this.isSignature(t$1, s.CENTRAL_FILE_HEADER) || (this.reader.zero = n$1);
						else if (n$1 < 0) throw new Error("Corrupted zip: missing " + Math.abs(n$1) + " bytes.");
					},
					prepareReader: function(e$1) {
						this.reader = n(e$1);
					},
					load: function(e$1) {
						this.prepareReader(e$1), this.readEndOfCentral(), this.readCentralDir(), this.readLocalFiles();
					}
				}, t.exports = h;
			}, {
				"./reader/readerFor": 22,
				"./signature": 23,
				"./support": 30,
				"./utils": 32,
				"./zipEntry": 34
			}],
			34: [function(e, t, r) {
				var n = e("./reader/readerFor"), s = e("./utils"), i = e("./compressedObject"), a = e("./crc32"), o = e("./utf8"), h = e("./compressions"), u = e("./support");
				function l(e$1, t$1) {
					this.options = e$1, this.loadOptions = t$1;
				}
				l.prototype = {
					isEncrypted: function() {
						return 1 == (1 & this.bitFlag);
					},
					useUTF8: function() {
						return 2048 == (2048 & this.bitFlag);
					},
					readLocalPart: function(e$1) {
						var t$1, r$1;
						if (e$1.skip(22), this.fileNameLength = e$1.readInt(2), r$1 = e$1.readInt(2), this.fileName = e$1.readData(this.fileNameLength), e$1.skip(r$1), -1 === this.compressedSize || -1 === this.uncompressedSize) throw new Error("Bug or corrupted zip : didn't get enough information from the central directory (compressedSize === -1 || uncompressedSize === -1)");
						if (null === (t$1 = function(e$2) {
							for (var t$2 in h) if (Object.prototype.hasOwnProperty.call(h, t$2) && h[t$2].magic === e$2) return h[t$2];
							return null;
						}(this.compressionMethod))) throw new Error("Corrupted zip : compression " + s.pretty(this.compressionMethod) + " unknown (inner file : " + s.transformTo("string", this.fileName) + ")");
						this.decompressed = new i(this.compressedSize, this.uncompressedSize, this.crc32, t$1, e$1.readData(this.compressedSize));
					},
					readCentralPart: function(e$1) {
						this.versionMadeBy = e$1.readInt(2), e$1.skip(2), this.bitFlag = e$1.readInt(2), this.compressionMethod = e$1.readString(2), this.date = e$1.readDate(), this.crc32 = e$1.readInt(4), this.compressedSize = e$1.readInt(4), this.uncompressedSize = e$1.readInt(4);
						var t$1 = e$1.readInt(2);
						if (this.extraFieldsLength = e$1.readInt(2), this.fileCommentLength = e$1.readInt(2), this.diskNumberStart = e$1.readInt(2), this.internalFileAttributes = e$1.readInt(2), this.externalFileAttributes = e$1.readInt(4), this.localHeaderOffset = e$1.readInt(4), this.isEncrypted()) throw new Error("Encrypted zip are not supported");
						e$1.skip(t$1), this.readExtraFields(e$1), this.parseZIP64ExtraField(e$1), this.fileComment = e$1.readData(this.fileCommentLength);
					},
					processAttributes: function() {
						this.unixPermissions = null, this.dosPermissions = null;
						var e$1 = this.versionMadeBy >> 8;
						this.dir = !!(16 & this.externalFileAttributes), 0 == e$1 && (this.dosPermissions = 63 & this.externalFileAttributes), 3 == e$1 && (this.unixPermissions = this.externalFileAttributes >> 16 & 65535), this.dir || "/" !== this.fileNameStr.slice(-1) || (this.dir = !0);
					},
					parseZIP64ExtraField: function() {
						if (this.extraFields[1]) {
							var e$1 = n(this.extraFields[1].value);
							this.uncompressedSize === s.MAX_VALUE_32BITS && (this.uncompressedSize = e$1.readInt(8)), this.compressedSize === s.MAX_VALUE_32BITS && (this.compressedSize = e$1.readInt(8)), this.localHeaderOffset === s.MAX_VALUE_32BITS && (this.localHeaderOffset = e$1.readInt(8)), this.diskNumberStart === s.MAX_VALUE_32BITS && (this.diskNumberStart = e$1.readInt(4));
						}
					},
					readExtraFields: function(e$1) {
						var t$1, r$1, n$1, i$1 = e$1.index + this.extraFieldsLength;
						for (this.extraFields || (this.extraFields = {}); e$1.index + 4 < i$1;) t$1 = e$1.readInt(2), r$1 = e$1.readInt(2), n$1 = e$1.readData(r$1), this.extraFields[t$1] = {
							id: t$1,
							length: r$1,
							value: n$1
						};
						e$1.setIndex(i$1);
					},
					handleUTF8: function() {
						var e$1 = u.uint8array ? "uint8array" : "array";
						if (this.useUTF8()) this.fileNameStr = o.utf8decode(this.fileName), this.fileCommentStr = o.utf8decode(this.fileComment);
						else {
							var t$1 = this.findExtraFieldUnicodePath();
							if (null !== t$1) this.fileNameStr = t$1;
							else {
								var r$1 = s.transformTo(e$1, this.fileName);
								this.fileNameStr = this.loadOptions.decodeFileName(r$1);
							}
							var n$1 = this.findExtraFieldUnicodeComment();
							if (null !== n$1) this.fileCommentStr = n$1;
							else {
								var i$1 = s.transformTo(e$1, this.fileComment);
								this.fileCommentStr = this.loadOptions.decodeFileName(i$1);
							}
						}
					},
					findExtraFieldUnicodePath: function() {
						var e$1 = this.extraFields[28789];
						if (e$1) {
							var t$1 = n(e$1.value);
							return 1 !== t$1.readInt(1) ? null : a(this.fileName) !== t$1.readInt(4) ? null : o.utf8decode(t$1.readData(e$1.length - 5));
						}
						return null;
					},
					findExtraFieldUnicodeComment: function() {
						var e$1 = this.extraFields[25461];
						if (e$1) {
							var t$1 = n(e$1.value);
							return 1 !== t$1.readInt(1) ? null : a(this.fileComment) !== t$1.readInt(4) ? null : o.utf8decode(t$1.readData(e$1.length - 5));
						}
						return null;
					}
				}, t.exports = l;
			}, {
				"./compressedObject": 2,
				"./compressions": 3,
				"./crc32": 4,
				"./reader/readerFor": 22,
				"./support": 30,
				"./utf8": 31,
				"./utils": 32
			}],
			35: [function(e, t, r) {
				function n(e$1, t$1, r$1) {
					this.name = e$1, this.dir = r$1.dir, this.date = r$1.date, this.comment = r$1.comment, this.unixPermissions = r$1.unixPermissions, this.dosPermissions = r$1.dosPermissions, this._data = t$1, this._dataBinary = r$1.binary, this.options = {
						compression: r$1.compression,
						compressionOptions: r$1.compressionOptions
					};
				}
				var s = e("./stream/StreamHelper"), i = e("./stream/DataWorker"), a = e("./utf8"), o = e("./compressedObject"), h = e("./stream/GenericWorker");
				n.prototype = {
					internalStream: function(e$1) {
						var t$1 = null, r$1 = "string";
						try {
							if (!e$1) throw new Error("No output type specified.");
							var n$1 = "string" === (r$1 = e$1.toLowerCase()) || "text" === r$1;
							"binarystring" !== r$1 && "text" !== r$1 || (r$1 = "string"), t$1 = this._decompressWorker();
							var i$1 = !this._dataBinary;
							i$1 && !n$1 && (t$1 = t$1.pipe(new a.Utf8EncodeWorker())), !i$1 && n$1 && (t$1 = t$1.pipe(new a.Utf8DecodeWorker()));
						} catch (e$2) {
							(t$1 = new h("error")).error(e$2);
						}
						return new s(t$1, r$1, "");
					},
					async: function(e$1, t$1) {
						return this.internalStream(e$1).accumulate(t$1);
					},
					nodeStream: function(e$1, t$1) {
						return this.internalStream(e$1 || "nodebuffer").toNodejsStream(t$1);
					},
					_compressWorker: function(e$1, t$1) {
						if (this._data instanceof o && this._data.compression.magic === e$1.magic) return this._data.getCompressedWorker();
						var r$1 = this._decompressWorker();
						return this._dataBinary || (r$1 = r$1.pipe(new a.Utf8EncodeWorker())), o.createWorkerFrom(r$1, e$1, t$1);
					},
					_decompressWorker: function() {
						return this._data instanceof o ? this._data.getContentWorker() : this._data instanceof h ? this._data : new i(this._data);
					}
				};
				for (var u = [
					"asText",
					"asBinary",
					"asNodeBuffer",
					"asUint8Array",
					"asArrayBuffer"
				], l = function() {
					throw new Error("This method has been removed in JSZip 3.0, please check the upgrade guide.");
				}, f = 0; f < u.length; f++) n.prototype[u[f]] = l;
				t.exports = n;
			}, {
				"./compressedObject": 2,
				"./stream/DataWorker": 27,
				"./stream/GenericWorker": 28,
				"./stream/StreamHelper": 29,
				"./utf8": 31
			}],
			36: [function(e, l, t) {
				(function(t$1) {
					var r, n, e$1 = t$1.MutationObserver || t$1.WebKitMutationObserver;
					if (e$1) {
						var i = 0, s = new e$1(u), a = t$1.document.createTextNode("");
						s.observe(a, { characterData: !0 }), r = function() {
							a.data = i = ++i % 2;
						};
					} else if (t$1.setImmediate || void 0 === t$1.MessageChannel) r = "document" in t$1 && "onreadystatechange" in t$1.document.createElement("script") ? function() {
						var e$2 = t$1.document.createElement("script");
						e$2.onreadystatechange = function() {
							u(), e$2.onreadystatechange = null, e$2.parentNode.removeChild(e$2), e$2 = null;
						}, t$1.document.documentElement.appendChild(e$2);
					} : function() {
						setTimeout(u, 0);
					};
					else {
						var o = new t$1.MessageChannel();
						o.port1.onmessage = u, r = function() {
							o.port2.postMessage(0);
						};
					}
					var h = [];
					function u() {
						var e$2, t$2;
						n = !0;
						for (var r$1 = h.length; r$1;) {
							for (t$2 = h, h = [], e$2 = -1; ++e$2 < r$1;) t$2[e$2]();
							r$1 = h.length;
						}
						n = !1;
					}
					l.exports = function(e$2) {
						1 !== h.push(e$2) || n || r();
					};
				}).call(this, "undefined" != typeof global ? global : "undefined" != typeof self ? self : "undefined" != typeof window ? window : {});
			}, {}],
			37: [function(e, t, r) {
				var i = e("immediate");
				function u() {}
				var l = {}, s = ["REJECTED"], a = ["FULFILLED"], n = ["PENDING"];
				function o(e$1) {
					if ("function" != typeof e$1) throw new TypeError("resolver must be a function");
					this.state = n, this.queue = [], this.outcome = void 0, e$1 !== u && d(this, e$1);
				}
				function h(e$1, t$1, r$1) {
					this.promise = e$1, "function" == typeof t$1 && (this.onFulfilled = t$1, this.callFulfilled = this.otherCallFulfilled), "function" == typeof r$1 && (this.onRejected = r$1, this.callRejected = this.otherCallRejected);
				}
				function f(t$1, r$1, n$1) {
					i(function() {
						var e$1;
						try {
							e$1 = r$1(n$1);
						} catch (e$2) {
							return l.reject(t$1, e$2);
						}
						e$1 === t$1 ? l.reject(t$1, /* @__PURE__ */ new TypeError("Cannot resolve promise with itself")) : l.resolve(t$1, e$1);
					});
				}
				function c(e$1) {
					var t$1 = e$1 && e$1.then;
					if (e$1 && ("object" == typeof e$1 || "function" == typeof e$1) && "function" == typeof t$1) return function() {
						t$1.apply(e$1, arguments);
					};
				}
				function d(t$1, e$1) {
					var r$1 = !1;
					function n$1(e$2) {
						r$1 || (r$1 = !0, l.reject(t$1, e$2));
					}
					function i$1(e$2) {
						r$1 || (r$1 = !0, l.resolve(t$1, e$2));
					}
					var s$1 = p(function() {
						e$1(i$1, n$1);
					});
					"error" === s$1.status && n$1(s$1.value);
				}
				function p(e$1, t$1) {
					var r$1 = {};
					try {
						r$1.value = e$1(t$1), r$1.status = "success";
					} catch (e$2) {
						r$1.status = "error", r$1.value = e$2;
					}
					return r$1;
				}
				(t.exports = o).prototype.finally = function(t$1) {
					if ("function" != typeof t$1) return this;
					var r$1 = this.constructor;
					return this.then(function(e$1) {
						return r$1.resolve(t$1()).then(function() {
							return e$1;
						});
					}, function(e$1) {
						return r$1.resolve(t$1()).then(function() {
							throw e$1;
						});
					});
				}, o.prototype.catch = function(e$1) {
					return this.then(null, e$1);
				}, o.prototype.then = function(e$1, t$1) {
					if ("function" != typeof e$1 && this.state === a || "function" != typeof t$1 && this.state === s) return this;
					var r$1 = new this.constructor(u);
					this.state !== n ? f(r$1, this.state === a ? e$1 : t$1, this.outcome) : this.queue.push(new h(r$1, e$1, t$1));
					return r$1;
				}, h.prototype.callFulfilled = function(e$1) {
					l.resolve(this.promise, e$1);
				}, h.prototype.otherCallFulfilled = function(e$1) {
					f(this.promise, this.onFulfilled, e$1);
				}, h.prototype.callRejected = function(e$1) {
					l.reject(this.promise, e$1);
				}, h.prototype.otherCallRejected = function(e$1) {
					f(this.promise, this.onRejected, e$1);
				}, l.resolve = function(e$1, t$1) {
					var r$1 = p(c, t$1);
					if ("error" === r$1.status) return l.reject(e$1, r$1.value);
					var n$1 = r$1.value;
					if (n$1) d(e$1, n$1);
					else {
						e$1.state = a, e$1.outcome = t$1;
						for (var i$1 = -1, s$1 = e$1.queue.length; ++i$1 < s$1;) e$1.queue[i$1].callFulfilled(t$1);
					}
					return e$1;
				}, l.reject = function(e$1, t$1) {
					e$1.state = s, e$1.outcome = t$1;
					for (var r$1 = -1, n$1 = e$1.queue.length; ++r$1 < n$1;) e$1.queue[r$1].callRejected(t$1);
					return e$1;
				}, o.resolve = function(e$1) {
					if (e$1 instanceof this) return e$1;
					return l.resolve(new this(u), e$1);
				}, o.reject = function(e$1) {
					var t$1 = new this(u);
					return l.reject(t$1, e$1);
				}, o.all = function(e$1) {
					var r$1 = this;
					if ("[object Array]" !== Object.prototype.toString.call(e$1)) return this.reject(/* @__PURE__ */ new TypeError("must be an array"));
					var n$1 = e$1.length, i$1 = !1;
					if (!n$1) return this.resolve([]);
					var s$1 = new Array(n$1), a$1 = 0, t$1 = -1, o$1 = new this(u);
					for (; ++t$1 < n$1;) h$1(e$1[t$1], t$1);
					return o$1;
					function h$1(e$2, t$2) {
						r$1.resolve(e$2).then(function(e$3) {
							s$1[t$2] = e$3, ++a$1 !== n$1 || i$1 || (i$1 = !0, l.resolve(o$1, s$1));
						}, function(e$3) {
							i$1 || (i$1 = !0, l.reject(o$1, e$3));
						});
					}
				}, o.race = function(e$1) {
					var t$1 = this;
					if ("[object Array]" !== Object.prototype.toString.call(e$1)) return this.reject(/* @__PURE__ */ new TypeError("must be an array"));
					var r$1 = e$1.length, n$1 = !1;
					if (!r$1) return this.resolve([]);
					var i$1 = -1, s$1 = new this(u);
					for (; ++i$1 < r$1;) a$1 = e$1[i$1], t$1.resolve(a$1).then(function(e$2) {
						n$1 || (n$1 = !0, l.resolve(s$1, e$2));
					}, function(e$2) {
						n$1 || (n$1 = !0, l.reject(s$1, e$2));
					});
					var a$1;
					return s$1;
				};
			}, { immediate: 36 }],
			38: [function(e, t, r) {
				var n = {};
				(0, e("./lib/utils/common").assign)(n, e("./lib/deflate"), e("./lib/inflate"), e("./lib/zlib/constants")), t.exports = n;
			}, {
				"./lib/deflate": 39,
				"./lib/inflate": 40,
				"./lib/utils/common": 41,
				"./lib/zlib/constants": 44
			}],
			39: [function(e, t, r) {
				var a = e("./zlib/deflate"), o = e("./utils/common"), h = e("./utils/strings"), i = e("./zlib/messages"), s = e("./zlib/zstream"), u = Object.prototype.toString, l = 0, f = -1, c = 0, d = 8;
				function p(e$1) {
					if (!(this instanceof p)) return new p(e$1);
					this.options = o.assign({
						level: f,
						method: d,
						chunkSize: 16384,
						windowBits: 15,
						memLevel: 8,
						strategy: c,
						to: ""
					}, e$1 || {});
					var t$1 = this.options;
					t$1.raw && 0 < t$1.windowBits ? t$1.windowBits = -t$1.windowBits : t$1.gzip && 0 < t$1.windowBits && t$1.windowBits < 16 && (t$1.windowBits += 16), this.err = 0, this.msg = "", this.ended = !1, this.chunks = [], this.strm = new s(), this.strm.avail_out = 0;
					var r$1 = a.deflateInit2(this.strm, t$1.level, t$1.method, t$1.windowBits, t$1.memLevel, t$1.strategy);
					if (r$1 !== l) throw new Error(i[r$1]);
					if (t$1.header && a.deflateSetHeader(this.strm, t$1.header), t$1.dictionary) {
						var n$1;
						if (n$1 = "string" == typeof t$1.dictionary ? h.string2buf(t$1.dictionary) : "[object ArrayBuffer]" === u.call(t$1.dictionary) ? new Uint8Array(t$1.dictionary) : t$1.dictionary, (r$1 = a.deflateSetDictionary(this.strm, n$1)) !== l) throw new Error(i[r$1]);
						this._dict_set = !0;
					}
				}
				function n(e$1, t$1) {
					var r$1 = new p(t$1);
					if (r$1.push(e$1, !0), r$1.err) throw r$1.msg || i[r$1.err];
					return r$1.result;
				}
				p.prototype.push = function(e$1, t$1) {
					var r$1, n$1, i$1 = this.strm, s$1 = this.options.chunkSize;
					if (this.ended) return !1;
					n$1 = t$1 === ~~t$1 ? t$1 : !0 === t$1 ? 4 : 0, "string" == typeof e$1 ? i$1.input = h.string2buf(e$1) : "[object ArrayBuffer]" === u.call(e$1) ? i$1.input = new Uint8Array(e$1) : i$1.input = e$1, i$1.next_in = 0, i$1.avail_in = i$1.input.length;
					do {
						if (0 === i$1.avail_out && (i$1.output = new o.Buf8(s$1), i$1.next_out = 0, i$1.avail_out = s$1), 1 !== (r$1 = a.deflate(i$1, n$1)) && r$1 !== l) return this.onEnd(r$1), !(this.ended = !0);
						0 !== i$1.avail_out && (0 !== i$1.avail_in || 4 !== n$1 && 2 !== n$1) || ("string" === this.options.to ? this.onData(h.buf2binstring(o.shrinkBuf(i$1.output, i$1.next_out))) : this.onData(o.shrinkBuf(i$1.output, i$1.next_out)));
					} while ((0 < i$1.avail_in || 0 === i$1.avail_out) && 1 !== r$1);
					return 4 === n$1 ? (r$1 = a.deflateEnd(this.strm), this.onEnd(r$1), this.ended = !0, r$1 === l) : 2 !== n$1 || (this.onEnd(l), !(i$1.avail_out = 0));
				}, p.prototype.onData = function(e$1) {
					this.chunks.push(e$1);
				}, p.prototype.onEnd = function(e$1) {
					e$1 === l && ("string" === this.options.to ? this.result = this.chunks.join("") : this.result = o.flattenChunks(this.chunks)), this.chunks = [], this.err = e$1, this.msg = this.strm.msg;
				}, r.Deflate = p, r.deflate = n, r.deflateRaw = function(e$1, t$1) {
					return (t$1 = t$1 || {}).raw = !0, n(e$1, t$1);
				}, r.gzip = function(e$1, t$1) {
					return (t$1 = t$1 || {}).gzip = !0, n(e$1, t$1);
				};
			}, {
				"./utils/common": 41,
				"./utils/strings": 42,
				"./zlib/deflate": 46,
				"./zlib/messages": 51,
				"./zlib/zstream": 53
			}],
			40: [function(e, t, r) {
				var c = e("./zlib/inflate"), d = e("./utils/common"), p = e("./utils/strings"), m = e("./zlib/constants"), n = e("./zlib/messages"), i = e("./zlib/zstream"), s = e("./zlib/gzheader"), _ = Object.prototype.toString;
				function a(e$1) {
					if (!(this instanceof a)) return new a(e$1);
					this.options = d.assign({
						chunkSize: 16384,
						windowBits: 0,
						to: ""
					}, e$1 || {});
					var t$1 = this.options;
					t$1.raw && 0 <= t$1.windowBits && t$1.windowBits < 16 && (t$1.windowBits = -t$1.windowBits, 0 === t$1.windowBits && (t$1.windowBits = -15)), !(0 <= t$1.windowBits && t$1.windowBits < 16) || e$1 && e$1.windowBits || (t$1.windowBits += 32), 15 < t$1.windowBits && t$1.windowBits < 48 && 0 == (15 & t$1.windowBits) && (t$1.windowBits |= 15), this.err = 0, this.msg = "", this.ended = !1, this.chunks = [], this.strm = new i(), this.strm.avail_out = 0;
					var r$1 = c.inflateInit2(this.strm, t$1.windowBits);
					if (r$1 !== m.Z_OK) throw new Error(n[r$1]);
					this.header = new s(), c.inflateGetHeader(this.strm, this.header);
				}
				function o(e$1, t$1) {
					var r$1 = new a(t$1);
					if (r$1.push(e$1, !0), r$1.err) throw r$1.msg || n[r$1.err];
					return r$1.result;
				}
				a.prototype.push = function(e$1, t$1) {
					var r$1, n$1, i$1, s$1, a$1, o$1, h = this.strm, u = this.options.chunkSize, l = this.options.dictionary, f = !1;
					if (this.ended) return !1;
					n$1 = t$1 === ~~t$1 ? t$1 : !0 === t$1 ? m.Z_FINISH : m.Z_NO_FLUSH, "string" == typeof e$1 ? h.input = p.binstring2buf(e$1) : "[object ArrayBuffer]" === _.call(e$1) ? h.input = new Uint8Array(e$1) : h.input = e$1, h.next_in = 0, h.avail_in = h.input.length;
					do {
						if (0 === h.avail_out && (h.output = new d.Buf8(u), h.next_out = 0, h.avail_out = u), (r$1 = c.inflate(h, m.Z_NO_FLUSH)) === m.Z_NEED_DICT && l && (o$1 = "string" == typeof l ? p.string2buf(l) : "[object ArrayBuffer]" === _.call(l) ? new Uint8Array(l) : l, r$1 = c.inflateSetDictionary(this.strm, o$1)), r$1 === m.Z_BUF_ERROR && !0 === f && (r$1 = m.Z_OK, f = !1), r$1 !== m.Z_STREAM_END && r$1 !== m.Z_OK) return this.onEnd(r$1), !(this.ended = !0);
						h.next_out && (0 !== h.avail_out && r$1 !== m.Z_STREAM_END && (0 !== h.avail_in || n$1 !== m.Z_FINISH && n$1 !== m.Z_SYNC_FLUSH) || ("string" === this.options.to ? (i$1 = p.utf8border(h.output, h.next_out), s$1 = h.next_out - i$1, a$1 = p.buf2string(h.output, i$1), h.next_out = s$1, h.avail_out = u - s$1, s$1 && d.arraySet(h.output, h.output, i$1, s$1, 0), this.onData(a$1)) : this.onData(d.shrinkBuf(h.output, h.next_out)))), 0 === h.avail_in && 0 === h.avail_out && (f = !0);
					} while ((0 < h.avail_in || 0 === h.avail_out) && r$1 !== m.Z_STREAM_END);
					return r$1 === m.Z_STREAM_END && (n$1 = m.Z_FINISH), n$1 === m.Z_FINISH ? (r$1 = c.inflateEnd(this.strm), this.onEnd(r$1), this.ended = !0, r$1 === m.Z_OK) : n$1 !== m.Z_SYNC_FLUSH || (this.onEnd(m.Z_OK), !(h.avail_out = 0));
				}, a.prototype.onData = function(e$1) {
					this.chunks.push(e$1);
				}, a.prototype.onEnd = function(e$1) {
					e$1 === m.Z_OK && ("string" === this.options.to ? this.result = this.chunks.join("") : this.result = d.flattenChunks(this.chunks)), this.chunks = [], this.err = e$1, this.msg = this.strm.msg;
				}, r.Inflate = a, r.inflate = o, r.inflateRaw = function(e$1, t$1) {
					return (t$1 = t$1 || {}).raw = !0, o(e$1, t$1);
				}, r.ungzip = o;
			}, {
				"./utils/common": 41,
				"./utils/strings": 42,
				"./zlib/constants": 44,
				"./zlib/gzheader": 47,
				"./zlib/inflate": 49,
				"./zlib/messages": 51,
				"./zlib/zstream": 53
			}],
			41: [function(e, t, r) {
				var n = "undefined" != typeof Uint8Array && "undefined" != typeof Uint16Array && "undefined" != typeof Int32Array;
				r.assign = function(e$1) {
					for (var t$1 = Array.prototype.slice.call(arguments, 1); t$1.length;) {
						var r$1 = t$1.shift();
						if (r$1) {
							if ("object" != typeof r$1) throw new TypeError(r$1 + "must be non-object");
							for (var n$1 in r$1) r$1.hasOwnProperty(n$1) && (e$1[n$1] = r$1[n$1]);
						}
					}
					return e$1;
				}, r.shrinkBuf = function(e$1, t$1) {
					return e$1.length === t$1 ? e$1 : e$1.subarray ? e$1.subarray(0, t$1) : (e$1.length = t$1, e$1);
				};
				var i = {
					arraySet: function(e$1, t$1, r$1, n$1, i$1) {
						if (t$1.subarray && e$1.subarray) e$1.set(t$1.subarray(r$1, r$1 + n$1), i$1);
						else for (var s$1 = 0; s$1 < n$1; s$1++) e$1[i$1 + s$1] = t$1[r$1 + s$1];
					},
					flattenChunks: function(e$1) {
						var t$1, r$1, n$1, i$1, s$1, a;
						for (t$1 = n$1 = 0, r$1 = e$1.length; t$1 < r$1; t$1++) n$1 += e$1[t$1].length;
						for (a = new Uint8Array(n$1), t$1 = i$1 = 0, r$1 = e$1.length; t$1 < r$1; t$1++) s$1 = e$1[t$1], a.set(s$1, i$1), i$1 += s$1.length;
						return a;
					}
				}, s = {
					arraySet: function(e$1, t$1, r$1, n$1, i$1) {
						for (var s$1 = 0; s$1 < n$1; s$1++) e$1[i$1 + s$1] = t$1[r$1 + s$1];
					},
					flattenChunks: function(e$1) {
						return [].concat.apply([], e$1);
					}
				};
				r.setTyped = function(e$1) {
					e$1 ? (r.Buf8 = Uint8Array, r.Buf16 = Uint16Array, r.Buf32 = Int32Array, r.assign(r, i)) : (r.Buf8 = Array, r.Buf16 = Array, r.Buf32 = Array, r.assign(r, s));
				}, r.setTyped(n);
			}, {}],
			42: [function(e, t, r) {
				var h = e("./common"), i = !0, s = !0;
				try {
					String.fromCharCode.apply(null, [0]);
				} catch (e$1) {
					i = !1;
				}
				try {
					String.fromCharCode.apply(null, new Uint8Array(1));
				} catch (e$1) {
					s = !1;
				}
				for (var u = new h.Buf8(256), n = 0; n < 256; n++) u[n] = 252 <= n ? 6 : 248 <= n ? 5 : 240 <= n ? 4 : 224 <= n ? 3 : 192 <= n ? 2 : 1;
				function l(e$1, t$1) {
					if (t$1 < 65537 && (e$1.subarray && s || !e$1.subarray && i)) return String.fromCharCode.apply(null, h.shrinkBuf(e$1, t$1));
					for (var r$1 = "", n$1 = 0; n$1 < t$1; n$1++) r$1 += String.fromCharCode(e$1[n$1]);
					return r$1;
				}
				u[254] = u[254] = 1, r.string2buf = function(e$1) {
					var t$1, r$1, n$1, i$1, s$1, a = e$1.length, o = 0;
					for (i$1 = 0; i$1 < a; i$1++) 55296 == (64512 & (r$1 = e$1.charCodeAt(i$1))) && i$1 + 1 < a && 56320 == (64512 & (n$1 = e$1.charCodeAt(i$1 + 1))) && (r$1 = 65536 + (r$1 - 55296 << 10) + (n$1 - 56320), i$1++), o += r$1 < 128 ? 1 : r$1 < 2048 ? 2 : r$1 < 65536 ? 3 : 4;
					for (t$1 = new h.Buf8(o), i$1 = s$1 = 0; s$1 < o; i$1++) 55296 == (64512 & (r$1 = e$1.charCodeAt(i$1))) && i$1 + 1 < a && 56320 == (64512 & (n$1 = e$1.charCodeAt(i$1 + 1))) && (r$1 = 65536 + (r$1 - 55296 << 10) + (n$1 - 56320), i$1++), r$1 < 128 ? t$1[s$1++] = r$1 : (r$1 < 2048 ? t$1[s$1++] = 192 | r$1 >>> 6 : (r$1 < 65536 ? t$1[s$1++] = 224 | r$1 >>> 12 : (t$1[s$1++] = 240 | r$1 >>> 18, t$1[s$1++] = 128 | r$1 >>> 12 & 63), t$1[s$1++] = 128 | r$1 >>> 6 & 63), t$1[s$1++] = 128 | 63 & r$1);
					return t$1;
				}, r.buf2binstring = function(e$1) {
					return l(e$1, e$1.length);
				}, r.binstring2buf = function(e$1) {
					for (var t$1 = new h.Buf8(e$1.length), r$1 = 0, n$1 = t$1.length; r$1 < n$1; r$1++) t$1[r$1] = e$1.charCodeAt(r$1);
					return t$1;
				}, r.buf2string = function(e$1, t$1) {
					var r$1, n$1, i$1, s$1, a = t$1 || e$1.length, o = new Array(2 * a);
					for (r$1 = n$1 = 0; r$1 < a;) if ((i$1 = e$1[r$1++]) < 128) o[n$1++] = i$1;
					else if (4 < (s$1 = u[i$1])) o[n$1++] = 65533, r$1 += s$1 - 1;
					else {
						for (i$1 &= 2 === s$1 ? 31 : 3 === s$1 ? 15 : 7; 1 < s$1 && r$1 < a;) i$1 = i$1 << 6 | 63 & e$1[r$1++], s$1--;
						1 < s$1 ? o[n$1++] = 65533 : i$1 < 65536 ? o[n$1++] = i$1 : (i$1 -= 65536, o[n$1++] = 55296 | i$1 >> 10 & 1023, o[n$1++] = 56320 | 1023 & i$1);
					}
					return l(o, n$1);
				}, r.utf8border = function(e$1, t$1) {
					var r$1;
					for ((t$1 = t$1 || e$1.length) > e$1.length && (t$1 = e$1.length), r$1 = t$1 - 1; 0 <= r$1 && 128 == (192 & e$1[r$1]);) r$1--;
					return r$1 < 0 ? t$1 : 0 === r$1 ? t$1 : r$1 + u[e$1[r$1]] > t$1 ? r$1 : t$1;
				};
			}, { "./common": 41 }],
			43: [function(e, t, r) {
				t.exports = function(e$1, t$1, r$1, n) {
					for (var i = 65535 & e$1 | 0, s = e$1 >>> 16 & 65535 | 0, a = 0; 0 !== r$1;) {
						for (r$1 -= a = 2e3 < r$1 ? 2e3 : r$1; s = s + (i = i + t$1[n++] | 0) | 0, --a;);
						i %= 65521, s %= 65521;
					}
					return i | s << 16 | 0;
				};
			}, {}],
			44: [function(e, t, r) {
				t.exports = {
					Z_NO_FLUSH: 0,
					Z_PARTIAL_FLUSH: 1,
					Z_SYNC_FLUSH: 2,
					Z_FULL_FLUSH: 3,
					Z_FINISH: 4,
					Z_BLOCK: 5,
					Z_TREES: 6,
					Z_OK: 0,
					Z_STREAM_END: 1,
					Z_NEED_DICT: 2,
					Z_ERRNO: -1,
					Z_STREAM_ERROR: -2,
					Z_DATA_ERROR: -3,
					Z_BUF_ERROR: -5,
					Z_NO_COMPRESSION: 0,
					Z_BEST_SPEED: 1,
					Z_BEST_COMPRESSION: 9,
					Z_DEFAULT_COMPRESSION: -1,
					Z_FILTERED: 1,
					Z_HUFFMAN_ONLY: 2,
					Z_RLE: 3,
					Z_FIXED: 4,
					Z_DEFAULT_STRATEGY: 0,
					Z_BINARY: 0,
					Z_TEXT: 1,
					Z_UNKNOWN: 2,
					Z_DEFLATED: 8
				};
			}, {}],
			45: [function(e, t, r) {
				var o = function() {
					for (var e$1, t$1 = [], r$1 = 0; r$1 < 256; r$1++) {
						e$1 = r$1;
						for (var n = 0; n < 8; n++) e$1 = 1 & e$1 ? 3988292384 ^ e$1 >>> 1 : e$1 >>> 1;
						t$1[r$1] = e$1;
					}
					return t$1;
				}();
				t.exports = function(e$1, t$1, r$1, n) {
					var i = o, s = n + r$1;
					e$1 ^= -1;
					for (var a = n; a < s; a++) e$1 = e$1 >>> 8 ^ i[255 & (e$1 ^ t$1[a])];
					return -1 ^ e$1;
				};
			}, {}],
			46: [function(e, t, r) {
				var h, c = e("../utils/common"), u = e("./trees"), d = e("./adler32"), p = e("./crc32"), n = e("./messages"), l = 0, f = 4, m = 0, _ = -2, g = -1, b = 4, i = 2, v = 8, y = 9, s = 286, a = 30, o = 19, w = 2 * s + 1, k = 15, x = 3, S = 258, z = S + x + 1, C = 42, E = 113, A = 1, I = 2, O = 3, B = 4;
				function R(e$1, t$1) {
					return e$1.msg = n[t$1], t$1;
				}
				function T(e$1) {
					return (e$1 << 1) - (4 < e$1 ? 9 : 0);
				}
				function D(e$1) {
					for (var t$1 = e$1.length; 0 <= --t$1;) e$1[t$1] = 0;
				}
				function F(e$1) {
					var t$1 = e$1.state, r$1 = t$1.pending;
					r$1 > e$1.avail_out && (r$1 = e$1.avail_out), 0 !== r$1 && (c.arraySet(e$1.output, t$1.pending_buf, t$1.pending_out, r$1, e$1.next_out), e$1.next_out += r$1, t$1.pending_out += r$1, e$1.total_out += r$1, e$1.avail_out -= r$1, t$1.pending -= r$1, 0 === t$1.pending && (t$1.pending_out = 0));
				}
				function N(e$1, t$1) {
					u._tr_flush_block(e$1, 0 <= e$1.block_start ? e$1.block_start : -1, e$1.strstart - e$1.block_start, t$1), e$1.block_start = e$1.strstart, F(e$1.strm);
				}
				function U(e$1, t$1) {
					e$1.pending_buf[e$1.pending++] = t$1;
				}
				function P(e$1, t$1) {
					e$1.pending_buf[e$1.pending++] = t$1 >>> 8 & 255, e$1.pending_buf[e$1.pending++] = 255 & t$1;
				}
				function L(e$1, t$1) {
					var r$1, n$1, i$1 = e$1.max_chain_length, s$1 = e$1.strstart, a$1 = e$1.prev_length, o$1 = e$1.nice_match, h$1 = e$1.strstart > e$1.w_size - z ? e$1.strstart - (e$1.w_size - z) : 0, u$1 = e$1.window, l$1 = e$1.w_mask, f$1 = e$1.prev, c$1 = e$1.strstart + S, d$1 = u$1[s$1 + a$1 - 1], p$1 = u$1[s$1 + a$1];
					e$1.prev_length >= e$1.good_match && (i$1 >>= 2), o$1 > e$1.lookahead && (o$1 = e$1.lookahead);
					do
						if (u$1[(r$1 = t$1) + a$1] === p$1 && u$1[r$1 + a$1 - 1] === d$1 && u$1[r$1] === u$1[s$1] && u$1[++r$1] === u$1[s$1 + 1]) {
							s$1 += 2, r$1++;
							do							;
while (u$1[++s$1] === u$1[++r$1] && u$1[++s$1] === u$1[++r$1] && u$1[++s$1] === u$1[++r$1] && u$1[++s$1] === u$1[++r$1] && u$1[++s$1] === u$1[++r$1] && u$1[++s$1] === u$1[++r$1] && u$1[++s$1] === u$1[++r$1] && u$1[++s$1] === u$1[++r$1] && s$1 < c$1);
							if (n$1 = S - (c$1 - s$1), s$1 = c$1 - S, a$1 < n$1) {
								if (e$1.match_start = t$1, o$1 <= (a$1 = n$1)) break;
								d$1 = u$1[s$1 + a$1 - 1], p$1 = u$1[s$1 + a$1];
							}
						}
					while ((t$1 = f$1[t$1 & l$1]) > h$1 && 0 != --i$1);
					return a$1 <= e$1.lookahead ? a$1 : e$1.lookahead;
				}
				function j(e$1) {
					var t$1, r$1, n$1, i$1, s$1, a$1, o$1, h$1, u$1, l$1, f$1 = e$1.w_size;
					do {
						if (i$1 = e$1.window_size - e$1.lookahead - e$1.strstart, e$1.strstart >= f$1 + (f$1 - z)) {
							for (c.arraySet(e$1.window, e$1.window, f$1, f$1, 0), e$1.match_start -= f$1, e$1.strstart -= f$1, e$1.block_start -= f$1, t$1 = r$1 = e$1.hash_size; n$1 = e$1.head[--t$1], e$1.head[t$1] = f$1 <= n$1 ? n$1 - f$1 : 0, --r$1;);
							for (t$1 = r$1 = f$1; n$1 = e$1.prev[--t$1], e$1.prev[t$1] = f$1 <= n$1 ? n$1 - f$1 : 0, --r$1;);
							i$1 += f$1;
						}
						if (0 === e$1.strm.avail_in) break;
						if (a$1 = e$1.strm, o$1 = e$1.window, h$1 = e$1.strstart + e$1.lookahead, u$1 = i$1, l$1 = void 0, l$1 = a$1.avail_in, u$1 < l$1 && (l$1 = u$1), r$1 = 0 === l$1 ? 0 : (a$1.avail_in -= l$1, c.arraySet(o$1, a$1.input, a$1.next_in, l$1, h$1), 1 === a$1.state.wrap ? a$1.adler = d(a$1.adler, o$1, l$1, h$1) : 2 === a$1.state.wrap && (a$1.adler = p(a$1.adler, o$1, l$1, h$1)), a$1.next_in += l$1, a$1.total_in += l$1, l$1), e$1.lookahead += r$1, e$1.lookahead + e$1.insert >= x) for (s$1 = e$1.strstart - e$1.insert, e$1.ins_h = e$1.window[s$1], e$1.ins_h = (e$1.ins_h << e$1.hash_shift ^ e$1.window[s$1 + 1]) & e$1.hash_mask; e$1.insert && (e$1.ins_h = (e$1.ins_h << e$1.hash_shift ^ e$1.window[s$1 + x - 1]) & e$1.hash_mask, e$1.prev[s$1 & e$1.w_mask] = e$1.head[e$1.ins_h], e$1.head[e$1.ins_h] = s$1, s$1++, e$1.insert--, !(e$1.lookahead + e$1.insert < x)););
					} while (e$1.lookahead < z && 0 !== e$1.strm.avail_in);
				}
				function Z(e$1, t$1) {
					for (var r$1, n$1;;) {
						if (e$1.lookahead < z) {
							if (j(e$1), e$1.lookahead < z && t$1 === l) return A;
							if (0 === e$1.lookahead) break;
						}
						if (r$1 = 0, e$1.lookahead >= x && (e$1.ins_h = (e$1.ins_h << e$1.hash_shift ^ e$1.window[e$1.strstart + x - 1]) & e$1.hash_mask, r$1 = e$1.prev[e$1.strstart & e$1.w_mask] = e$1.head[e$1.ins_h], e$1.head[e$1.ins_h] = e$1.strstart), 0 !== r$1 && e$1.strstart - r$1 <= e$1.w_size - z && (e$1.match_length = L(e$1, r$1)), e$1.match_length >= x) if (n$1 = u._tr_tally(e$1, e$1.strstart - e$1.match_start, e$1.match_length - x), e$1.lookahead -= e$1.match_length, e$1.match_length <= e$1.max_lazy_match && e$1.lookahead >= x) {
							for (e$1.match_length--; e$1.strstart++, e$1.ins_h = (e$1.ins_h << e$1.hash_shift ^ e$1.window[e$1.strstart + x - 1]) & e$1.hash_mask, r$1 = e$1.prev[e$1.strstart & e$1.w_mask] = e$1.head[e$1.ins_h], e$1.head[e$1.ins_h] = e$1.strstart, 0 != --e$1.match_length;);
							e$1.strstart++;
						} else e$1.strstart += e$1.match_length, e$1.match_length = 0, e$1.ins_h = e$1.window[e$1.strstart], e$1.ins_h = (e$1.ins_h << e$1.hash_shift ^ e$1.window[e$1.strstart + 1]) & e$1.hash_mask;
						else n$1 = u._tr_tally(e$1, 0, e$1.window[e$1.strstart]), e$1.lookahead--, e$1.strstart++;
						if (n$1 && (N(e$1, !1), 0 === e$1.strm.avail_out)) return A;
					}
					return e$1.insert = e$1.strstart < x - 1 ? e$1.strstart : x - 1, t$1 === f ? (N(e$1, !0), 0 === e$1.strm.avail_out ? O : B) : e$1.last_lit && (N(e$1, !1), 0 === e$1.strm.avail_out) ? A : I;
				}
				function W(e$1, t$1) {
					for (var r$1, n$1, i$1;;) {
						if (e$1.lookahead < z) {
							if (j(e$1), e$1.lookahead < z && t$1 === l) return A;
							if (0 === e$1.lookahead) break;
						}
						if (r$1 = 0, e$1.lookahead >= x && (e$1.ins_h = (e$1.ins_h << e$1.hash_shift ^ e$1.window[e$1.strstart + x - 1]) & e$1.hash_mask, r$1 = e$1.prev[e$1.strstart & e$1.w_mask] = e$1.head[e$1.ins_h], e$1.head[e$1.ins_h] = e$1.strstart), e$1.prev_length = e$1.match_length, e$1.prev_match = e$1.match_start, e$1.match_length = x - 1, 0 !== r$1 && e$1.prev_length < e$1.max_lazy_match && e$1.strstart - r$1 <= e$1.w_size - z && (e$1.match_length = L(e$1, r$1), e$1.match_length <= 5 && (1 === e$1.strategy || e$1.match_length === x && 4096 < e$1.strstart - e$1.match_start) && (e$1.match_length = x - 1)), e$1.prev_length >= x && e$1.match_length <= e$1.prev_length) {
							for (i$1 = e$1.strstart + e$1.lookahead - x, n$1 = u._tr_tally(e$1, e$1.strstart - 1 - e$1.prev_match, e$1.prev_length - x), e$1.lookahead -= e$1.prev_length - 1, e$1.prev_length -= 2; ++e$1.strstart <= i$1 && (e$1.ins_h = (e$1.ins_h << e$1.hash_shift ^ e$1.window[e$1.strstart + x - 1]) & e$1.hash_mask, r$1 = e$1.prev[e$1.strstart & e$1.w_mask] = e$1.head[e$1.ins_h], e$1.head[e$1.ins_h] = e$1.strstart), 0 != --e$1.prev_length;);
							if (e$1.match_available = 0, e$1.match_length = x - 1, e$1.strstart++, n$1 && (N(e$1, !1), 0 === e$1.strm.avail_out)) return A;
						} else if (e$1.match_available) {
							if ((n$1 = u._tr_tally(e$1, 0, e$1.window[e$1.strstart - 1])) && N(e$1, !1), e$1.strstart++, e$1.lookahead--, 0 === e$1.strm.avail_out) return A;
						} else e$1.match_available = 1, e$1.strstart++, e$1.lookahead--;
					}
					return e$1.match_available && (n$1 = u._tr_tally(e$1, 0, e$1.window[e$1.strstart - 1]), e$1.match_available = 0), e$1.insert = e$1.strstart < x - 1 ? e$1.strstart : x - 1, t$1 === f ? (N(e$1, !0), 0 === e$1.strm.avail_out ? O : B) : e$1.last_lit && (N(e$1, !1), 0 === e$1.strm.avail_out) ? A : I;
				}
				function M(e$1, t$1, r$1, n$1, i$1) {
					this.good_length = e$1, this.max_lazy = t$1, this.nice_length = r$1, this.max_chain = n$1, this.func = i$1;
				}
				function H() {
					this.strm = null, this.status = 0, this.pending_buf = null, this.pending_buf_size = 0, this.pending_out = 0, this.pending = 0, this.wrap = 0, this.gzhead = null, this.gzindex = 0, this.method = v, this.last_flush = -1, this.w_size = 0, this.w_bits = 0, this.w_mask = 0, this.window = null, this.window_size = 0, this.prev = null, this.head = null, this.ins_h = 0, this.hash_size = 0, this.hash_bits = 0, this.hash_mask = 0, this.hash_shift = 0, this.block_start = 0, this.match_length = 0, this.prev_match = 0, this.match_available = 0, this.strstart = 0, this.match_start = 0, this.lookahead = 0, this.prev_length = 0, this.max_chain_length = 0, this.max_lazy_match = 0, this.level = 0, this.strategy = 0, this.good_match = 0, this.nice_match = 0, this.dyn_ltree = new c.Buf16(2 * w), this.dyn_dtree = new c.Buf16(2 * (2 * a + 1)), this.bl_tree = new c.Buf16(2 * (2 * o + 1)), D(this.dyn_ltree), D(this.dyn_dtree), D(this.bl_tree), this.l_desc = null, this.d_desc = null, this.bl_desc = null, this.bl_count = new c.Buf16(k + 1), this.heap = new c.Buf16(2 * s + 1), D(this.heap), this.heap_len = 0, this.heap_max = 0, this.depth = new c.Buf16(2 * s + 1), D(this.depth), this.l_buf = 0, this.lit_bufsize = 0, this.last_lit = 0, this.d_buf = 0, this.opt_len = 0, this.static_len = 0, this.matches = 0, this.insert = 0, this.bi_buf = 0, this.bi_valid = 0;
				}
				function G(e$1) {
					var t$1;
					return e$1 && e$1.state ? (e$1.total_in = e$1.total_out = 0, e$1.data_type = i, (t$1 = e$1.state).pending = 0, t$1.pending_out = 0, t$1.wrap < 0 && (t$1.wrap = -t$1.wrap), t$1.status = t$1.wrap ? C : E, e$1.adler = 2 === t$1.wrap ? 0 : 1, t$1.last_flush = l, u._tr_init(t$1), m) : R(e$1, _);
				}
				function K(e$1) {
					var t$1 = G(e$1);
					return t$1 === m && function(e$2) {
						e$2.window_size = 2 * e$2.w_size, D(e$2.head), e$2.max_lazy_match = h[e$2.level].max_lazy, e$2.good_match = h[e$2.level].good_length, e$2.nice_match = h[e$2.level].nice_length, e$2.max_chain_length = h[e$2.level].max_chain, e$2.strstart = 0, e$2.block_start = 0, e$2.lookahead = 0, e$2.insert = 0, e$2.match_length = e$2.prev_length = x - 1, e$2.match_available = 0, e$2.ins_h = 0;
					}(e$1.state), t$1;
				}
				function Y(e$1, t$1, r$1, n$1, i$1, s$1) {
					if (!e$1) return _;
					var a$1 = 1;
					if (t$1 === g && (t$1 = 6), n$1 < 0 ? (a$1 = 0, n$1 = -n$1) : 15 < n$1 && (a$1 = 2, n$1 -= 16), i$1 < 1 || y < i$1 || r$1 !== v || n$1 < 8 || 15 < n$1 || t$1 < 0 || 9 < t$1 || s$1 < 0 || b < s$1) return R(e$1, _);
					8 === n$1 && (n$1 = 9);
					var o$1 = new H();
					return (e$1.state = o$1).strm = e$1, o$1.wrap = a$1, o$1.gzhead = null, o$1.w_bits = n$1, o$1.w_size = 1 << o$1.w_bits, o$1.w_mask = o$1.w_size - 1, o$1.hash_bits = i$1 + 7, o$1.hash_size = 1 << o$1.hash_bits, o$1.hash_mask = o$1.hash_size - 1, o$1.hash_shift = ~~((o$1.hash_bits + x - 1) / x), o$1.window = new c.Buf8(2 * o$1.w_size), o$1.head = new c.Buf16(o$1.hash_size), o$1.prev = new c.Buf16(o$1.w_size), o$1.lit_bufsize = 1 << i$1 + 6, o$1.pending_buf_size = 4 * o$1.lit_bufsize, o$1.pending_buf = new c.Buf8(o$1.pending_buf_size), o$1.d_buf = 1 * o$1.lit_bufsize, o$1.l_buf = 3 * o$1.lit_bufsize, o$1.level = t$1, o$1.strategy = s$1, o$1.method = r$1, K(e$1);
				}
				h = [
					new M(0, 0, 0, 0, function(e$1, t$1) {
						var r$1 = 65535;
						for (r$1 > e$1.pending_buf_size - 5 && (r$1 = e$1.pending_buf_size - 5);;) {
							if (e$1.lookahead <= 1) {
								if (j(e$1), 0 === e$1.lookahead && t$1 === l) return A;
								if (0 === e$1.lookahead) break;
							}
							e$1.strstart += e$1.lookahead, e$1.lookahead = 0;
							var n$1 = e$1.block_start + r$1;
							if ((0 === e$1.strstart || e$1.strstart >= n$1) && (e$1.lookahead = e$1.strstart - n$1, e$1.strstart = n$1, N(e$1, !1), 0 === e$1.strm.avail_out)) return A;
							if (e$1.strstart - e$1.block_start >= e$1.w_size - z && (N(e$1, !1), 0 === e$1.strm.avail_out)) return A;
						}
						return e$1.insert = 0, t$1 === f ? (N(e$1, !0), 0 === e$1.strm.avail_out ? O : B) : (e$1.strstart > e$1.block_start && (N(e$1, !1), e$1.strm.avail_out), A);
					}),
					new M(4, 4, 8, 4, Z),
					new M(4, 5, 16, 8, Z),
					new M(4, 6, 32, 32, Z),
					new M(4, 4, 16, 16, W),
					new M(8, 16, 32, 32, W),
					new M(8, 16, 128, 128, W),
					new M(8, 32, 128, 256, W),
					new M(32, 128, 258, 1024, W),
					new M(32, 258, 258, 4096, W)
				], r.deflateInit = function(e$1, t$1) {
					return Y(e$1, t$1, v, 15, 8, 0);
				}, r.deflateInit2 = Y, r.deflateReset = K, r.deflateResetKeep = G, r.deflateSetHeader = function(e$1, t$1) {
					return e$1 && e$1.state ? 2 !== e$1.state.wrap ? _ : (e$1.state.gzhead = t$1, m) : _;
				}, r.deflate = function(e$1, t$1) {
					var r$1, n$1, i$1, s$1;
					if (!e$1 || !e$1.state || 5 < t$1 || t$1 < 0) return e$1 ? R(e$1, _) : _;
					if (n$1 = e$1.state, !e$1.output || !e$1.input && 0 !== e$1.avail_in || 666 === n$1.status && t$1 !== f) return R(e$1, 0 === e$1.avail_out ? -5 : _);
					if (n$1.strm = e$1, r$1 = n$1.last_flush, n$1.last_flush = t$1, n$1.status === C) if (2 === n$1.wrap) e$1.adler = 0, U(n$1, 31), U(n$1, 139), U(n$1, 8), n$1.gzhead ? (U(n$1, (n$1.gzhead.text ? 1 : 0) + (n$1.gzhead.hcrc ? 2 : 0) + (n$1.gzhead.extra ? 4 : 0) + (n$1.gzhead.name ? 8 : 0) + (n$1.gzhead.comment ? 16 : 0)), U(n$1, 255 & n$1.gzhead.time), U(n$1, n$1.gzhead.time >> 8 & 255), U(n$1, n$1.gzhead.time >> 16 & 255), U(n$1, n$1.gzhead.time >> 24 & 255), U(n$1, 9 === n$1.level ? 2 : 2 <= n$1.strategy || n$1.level < 2 ? 4 : 0), U(n$1, 255 & n$1.gzhead.os), n$1.gzhead.extra && n$1.gzhead.extra.length && (U(n$1, 255 & n$1.gzhead.extra.length), U(n$1, n$1.gzhead.extra.length >> 8 & 255)), n$1.gzhead.hcrc && (e$1.adler = p(e$1.adler, n$1.pending_buf, n$1.pending, 0)), n$1.gzindex = 0, n$1.status = 69) : (U(n$1, 0), U(n$1, 0), U(n$1, 0), U(n$1, 0), U(n$1, 0), U(n$1, 9 === n$1.level ? 2 : 2 <= n$1.strategy || n$1.level < 2 ? 4 : 0), U(n$1, 3), n$1.status = E);
					else {
						var a$1 = v + (n$1.w_bits - 8 << 4) << 8;
						a$1 |= (2 <= n$1.strategy || n$1.level < 2 ? 0 : n$1.level < 6 ? 1 : 6 === n$1.level ? 2 : 3) << 6, 0 !== n$1.strstart && (a$1 |= 32), a$1 += 31 - a$1 % 31, n$1.status = E, P(n$1, a$1), 0 !== n$1.strstart && (P(n$1, e$1.adler >>> 16), P(n$1, 65535 & e$1.adler)), e$1.adler = 1;
					}
					if (69 === n$1.status) if (n$1.gzhead.extra) {
						for (i$1 = n$1.pending; n$1.gzindex < (65535 & n$1.gzhead.extra.length) && (n$1.pending !== n$1.pending_buf_size || (n$1.gzhead.hcrc && n$1.pending > i$1 && (e$1.adler = p(e$1.adler, n$1.pending_buf, n$1.pending - i$1, i$1)), F(e$1), i$1 = n$1.pending, n$1.pending !== n$1.pending_buf_size));) U(n$1, 255 & n$1.gzhead.extra[n$1.gzindex]), n$1.gzindex++;
						n$1.gzhead.hcrc && n$1.pending > i$1 && (e$1.adler = p(e$1.adler, n$1.pending_buf, n$1.pending - i$1, i$1)), n$1.gzindex === n$1.gzhead.extra.length && (n$1.gzindex = 0, n$1.status = 73);
					} else n$1.status = 73;
					if (73 === n$1.status) if (n$1.gzhead.name) {
						i$1 = n$1.pending;
						do {
							if (n$1.pending === n$1.pending_buf_size && (n$1.gzhead.hcrc && n$1.pending > i$1 && (e$1.adler = p(e$1.adler, n$1.pending_buf, n$1.pending - i$1, i$1)), F(e$1), i$1 = n$1.pending, n$1.pending === n$1.pending_buf_size)) {
								s$1 = 1;
								break;
							}
							s$1 = n$1.gzindex < n$1.gzhead.name.length ? 255 & n$1.gzhead.name.charCodeAt(n$1.gzindex++) : 0, U(n$1, s$1);
						} while (0 !== s$1);
						n$1.gzhead.hcrc && n$1.pending > i$1 && (e$1.adler = p(e$1.adler, n$1.pending_buf, n$1.pending - i$1, i$1)), 0 === s$1 && (n$1.gzindex = 0, n$1.status = 91);
					} else n$1.status = 91;
					if (91 === n$1.status) if (n$1.gzhead.comment) {
						i$1 = n$1.pending;
						do {
							if (n$1.pending === n$1.pending_buf_size && (n$1.gzhead.hcrc && n$1.pending > i$1 && (e$1.adler = p(e$1.adler, n$1.pending_buf, n$1.pending - i$1, i$1)), F(e$1), i$1 = n$1.pending, n$1.pending === n$1.pending_buf_size)) {
								s$1 = 1;
								break;
							}
							s$1 = n$1.gzindex < n$1.gzhead.comment.length ? 255 & n$1.gzhead.comment.charCodeAt(n$1.gzindex++) : 0, U(n$1, s$1);
						} while (0 !== s$1);
						n$1.gzhead.hcrc && n$1.pending > i$1 && (e$1.adler = p(e$1.adler, n$1.pending_buf, n$1.pending - i$1, i$1)), 0 === s$1 && (n$1.status = 103);
					} else n$1.status = 103;
					if (103 === n$1.status && (n$1.gzhead.hcrc ? (n$1.pending + 2 > n$1.pending_buf_size && F(e$1), n$1.pending + 2 <= n$1.pending_buf_size && (U(n$1, 255 & e$1.adler), U(n$1, e$1.adler >> 8 & 255), e$1.adler = 0, n$1.status = E)) : n$1.status = E), 0 !== n$1.pending) {
						if (F(e$1), 0 === e$1.avail_out) return n$1.last_flush = -1, m;
					} else if (0 === e$1.avail_in && T(t$1) <= T(r$1) && t$1 !== f) return R(e$1, -5);
					if (666 === n$1.status && 0 !== e$1.avail_in) return R(e$1, -5);
					if (0 !== e$1.avail_in || 0 !== n$1.lookahead || t$1 !== l && 666 !== n$1.status) {
						var o$1 = 2 === n$1.strategy ? function(e$2, t$2) {
							for (var r$2;;) {
								if (0 === e$2.lookahead && (j(e$2), 0 === e$2.lookahead)) {
									if (t$2 === l) return A;
									break;
								}
								if (e$2.match_length = 0, r$2 = u._tr_tally(e$2, 0, e$2.window[e$2.strstart]), e$2.lookahead--, e$2.strstart++, r$2 && (N(e$2, !1), 0 === e$2.strm.avail_out)) return A;
							}
							return e$2.insert = 0, t$2 === f ? (N(e$2, !0), 0 === e$2.strm.avail_out ? O : B) : e$2.last_lit && (N(e$2, !1), 0 === e$2.strm.avail_out) ? A : I;
						}(n$1, t$1) : 3 === n$1.strategy ? function(e$2, t$2) {
							for (var r$2, n$2, i$2, s$2, a$2 = e$2.window;;) {
								if (e$2.lookahead <= S) {
									if (j(e$2), e$2.lookahead <= S && t$2 === l) return A;
									if (0 === e$2.lookahead) break;
								}
								if (e$2.match_length = 0, e$2.lookahead >= x && 0 < e$2.strstart && (n$2 = a$2[i$2 = e$2.strstart - 1]) === a$2[++i$2] && n$2 === a$2[++i$2] && n$2 === a$2[++i$2]) {
									s$2 = e$2.strstart + S;
									do									;
while (n$2 === a$2[++i$2] && n$2 === a$2[++i$2] && n$2 === a$2[++i$2] && n$2 === a$2[++i$2] && n$2 === a$2[++i$2] && n$2 === a$2[++i$2] && n$2 === a$2[++i$2] && n$2 === a$2[++i$2] && i$2 < s$2);
									e$2.match_length = S - (s$2 - i$2), e$2.match_length > e$2.lookahead && (e$2.match_length = e$2.lookahead);
								}
								if (e$2.match_length >= x ? (r$2 = u._tr_tally(e$2, 1, e$2.match_length - x), e$2.lookahead -= e$2.match_length, e$2.strstart += e$2.match_length, e$2.match_length = 0) : (r$2 = u._tr_tally(e$2, 0, e$2.window[e$2.strstart]), e$2.lookahead--, e$2.strstart++), r$2 && (N(e$2, !1), 0 === e$2.strm.avail_out)) return A;
							}
							return e$2.insert = 0, t$2 === f ? (N(e$2, !0), 0 === e$2.strm.avail_out ? O : B) : e$2.last_lit && (N(e$2, !1), 0 === e$2.strm.avail_out) ? A : I;
						}(n$1, t$1) : h[n$1.level].func(n$1, t$1);
						if (o$1 !== O && o$1 !== B || (n$1.status = 666), o$1 === A || o$1 === O) return 0 === e$1.avail_out && (n$1.last_flush = -1), m;
						if (o$1 === I && (1 === t$1 ? u._tr_align(n$1) : 5 !== t$1 && (u._tr_stored_block(n$1, 0, 0, !1), 3 === t$1 && (D(n$1.head), 0 === n$1.lookahead && (n$1.strstart = 0, n$1.block_start = 0, n$1.insert = 0))), F(e$1), 0 === e$1.avail_out)) return n$1.last_flush = -1, m;
					}
					return t$1 !== f ? m : n$1.wrap <= 0 ? 1 : (2 === n$1.wrap ? (U(n$1, 255 & e$1.adler), U(n$1, e$1.adler >> 8 & 255), U(n$1, e$1.adler >> 16 & 255), U(n$1, e$1.adler >> 24 & 255), U(n$1, 255 & e$1.total_in), U(n$1, e$1.total_in >> 8 & 255), U(n$1, e$1.total_in >> 16 & 255), U(n$1, e$1.total_in >> 24 & 255)) : (P(n$1, e$1.adler >>> 16), P(n$1, 65535 & e$1.adler)), F(e$1), 0 < n$1.wrap && (n$1.wrap = -n$1.wrap), 0 !== n$1.pending ? m : 1);
				}, r.deflateEnd = function(e$1) {
					var t$1;
					return e$1 && e$1.state ? (t$1 = e$1.state.status) !== C && 69 !== t$1 && 73 !== t$1 && 91 !== t$1 && 103 !== t$1 && t$1 !== E && 666 !== t$1 ? R(e$1, _) : (e$1.state = null, t$1 === E ? R(e$1, -3) : m) : _;
				}, r.deflateSetDictionary = function(e$1, t$1) {
					var r$1, n$1, i$1, s$1, a$1, o$1, h$1, u$1, l$1 = t$1.length;
					if (!e$1 || !e$1.state) return _;
					if (2 === (s$1 = (r$1 = e$1.state).wrap) || 1 === s$1 && r$1.status !== C || r$1.lookahead) return _;
					for (1 === s$1 && (e$1.adler = d(e$1.adler, t$1, l$1, 0)), r$1.wrap = 0, l$1 >= r$1.w_size && (0 === s$1 && (D(r$1.head), r$1.strstart = 0, r$1.block_start = 0, r$1.insert = 0), u$1 = new c.Buf8(r$1.w_size), c.arraySet(u$1, t$1, l$1 - r$1.w_size, r$1.w_size, 0), t$1 = u$1, l$1 = r$1.w_size), a$1 = e$1.avail_in, o$1 = e$1.next_in, h$1 = e$1.input, e$1.avail_in = l$1, e$1.next_in = 0, e$1.input = t$1, j(r$1); r$1.lookahead >= x;) {
						for (n$1 = r$1.strstart, i$1 = r$1.lookahead - (x - 1); r$1.ins_h = (r$1.ins_h << r$1.hash_shift ^ r$1.window[n$1 + x - 1]) & r$1.hash_mask, r$1.prev[n$1 & r$1.w_mask] = r$1.head[r$1.ins_h], r$1.head[r$1.ins_h] = n$1, n$1++, --i$1;);
						r$1.strstart = n$1, r$1.lookahead = x - 1, j(r$1);
					}
					return r$1.strstart += r$1.lookahead, r$1.block_start = r$1.strstart, r$1.insert = r$1.lookahead, r$1.lookahead = 0, r$1.match_length = r$1.prev_length = x - 1, r$1.match_available = 0, e$1.next_in = o$1, e$1.input = h$1, e$1.avail_in = a$1, r$1.wrap = s$1, m;
				}, r.deflateInfo = "pako deflate (from Nodeca project)";
			}, {
				"../utils/common": 41,
				"./adler32": 43,
				"./crc32": 45,
				"./messages": 51,
				"./trees": 52
			}],
			47: [function(e, t, r) {
				t.exports = function() {
					this.text = 0, this.time = 0, this.xflags = 0, this.os = 0, this.extra = null, this.extra_len = 0, this.name = "", this.comment = "", this.hcrc = 0, this.done = !1;
				};
			}, {}],
			48: [function(e, t, r) {
				t.exports = function(e$1, t$1) {
					var r$1 = e$1.state, n = e$1.next_in, i, s, a, o, h, u, l, f, c, d, p, m, _, g, b, v, y, w, k, x, S, z = e$1.input, C;
					i = n + (e$1.avail_in - 5), s = e$1.next_out, C = e$1.output, a = s - (t$1 - e$1.avail_out), o = s + (e$1.avail_out - 257), h = r$1.dmax, u = r$1.wsize, l = r$1.whave, f = r$1.wnext, c = r$1.window, d = r$1.hold, p = r$1.bits, m = r$1.lencode, _ = r$1.distcode, g = (1 << r$1.lenbits) - 1, b = (1 << r$1.distbits) - 1;
					e: do {
						p < 15 && (d += z[n++] << p, p += 8, d += z[n++] << p, p += 8), v = m[d & g];
						t: for (;;) {
							if (d >>>= y = v >>> 24, p -= y, 0 === (y = v >>> 16 & 255)) C[s++] = 65535 & v;
							else {
								if (!(16 & y)) {
									if (0 == (64 & y)) {
										v = m[(65535 & v) + (d & (1 << y) - 1)];
										continue t;
									}
									if (32 & y) {
										r$1.mode = 12;
										break e;
									}
									e$1.msg = "invalid literal/length code", r$1.mode = 30;
									break e;
								}
								w = 65535 & v, (y &= 15) && (p < y && (d += z[n++] << p, p += 8), w += d & (1 << y) - 1, d >>>= y, p -= y), p < 15 && (d += z[n++] << p, p += 8, d += z[n++] << p, p += 8), v = _[d & b];
								r: for (;;) {
									if (d >>>= y = v >>> 24, p -= y, !(16 & (y = v >>> 16 & 255))) {
										if (0 == (64 & y)) {
											v = _[(65535 & v) + (d & (1 << y) - 1)];
											continue r;
										}
										e$1.msg = "invalid distance code", r$1.mode = 30;
										break e;
									}
									if (k = 65535 & v, p < (y &= 15) && (d += z[n++] << p, (p += 8) < y && (d += z[n++] << p, p += 8)), h < (k += d & (1 << y) - 1)) {
										e$1.msg = "invalid distance too far back", r$1.mode = 30;
										break e;
									}
									if (d >>>= y, p -= y, (y = s - a) < k) {
										if (l < (y = k - y) && r$1.sane) {
											e$1.msg = "invalid distance too far back", r$1.mode = 30;
											break e;
										}
										if (S = c, (x = 0) === f) {
											if (x += u - y, y < w) {
												for (w -= y; C[s++] = c[x++], --y;);
												x = s - k, S = C;
											}
										} else if (f < y) {
											if (x += u + f - y, (y -= f) < w) {
												for (w -= y; C[s++] = c[x++], --y;);
												if (x = 0, f < w) {
													for (w -= y = f; C[s++] = c[x++], --y;);
													x = s - k, S = C;
												}
											}
										} else if (x += f - y, y < w) {
											for (w -= y; C[s++] = c[x++], --y;);
											x = s - k, S = C;
										}
										for (; 2 < w;) C[s++] = S[x++], C[s++] = S[x++], C[s++] = S[x++], w -= 3;
										w && (C[s++] = S[x++], 1 < w && (C[s++] = S[x++]));
									} else {
										for (x = s - k; C[s++] = C[x++], C[s++] = C[x++], C[s++] = C[x++], 2 < (w -= 3););
										w && (C[s++] = C[x++], 1 < w && (C[s++] = C[x++]));
									}
									break;
								}
							}
							break;
						}
					} while (n < i && s < o);
					n -= w = p >> 3, d &= (1 << (p -= w << 3)) - 1, e$1.next_in = n, e$1.next_out = s, e$1.avail_in = n < i ? i - n + 5 : 5 - (n - i), e$1.avail_out = s < o ? o - s + 257 : 257 - (s - o), r$1.hold = d, r$1.bits = p;
				};
			}, {}],
			49: [function(e, t, r) {
				var I = e("../utils/common"), O = e("./adler32"), B = e("./crc32"), R = e("./inffast"), T = e("./inftrees"), D = 1, F = 2, N = 0, U = -2, P = 1, n = 852, i = 592;
				function L(e$1) {
					return (e$1 >>> 24 & 255) + (e$1 >>> 8 & 65280) + ((65280 & e$1) << 8) + ((255 & e$1) << 24);
				}
				function s() {
					this.mode = 0, this.last = !1, this.wrap = 0, this.havedict = !1, this.flags = 0, this.dmax = 0, this.check = 0, this.total = 0, this.head = null, this.wbits = 0, this.wsize = 0, this.whave = 0, this.wnext = 0, this.window = null, this.hold = 0, this.bits = 0, this.length = 0, this.offset = 0, this.extra = 0, this.lencode = null, this.distcode = null, this.lenbits = 0, this.distbits = 0, this.ncode = 0, this.nlen = 0, this.ndist = 0, this.have = 0, this.next = null, this.lens = new I.Buf16(320), this.work = new I.Buf16(288), this.lendyn = null, this.distdyn = null, this.sane = 0, this.back = 0, this.was = 0;
				}
				function a(e$1) {
					var t$1;
					return e$1 && e$1.state ? (t$1 = e$1.state, e$1.total_in = e$1.total_out = t$1.total = 0, e$1.msg = "", t$1.wrap && (e$1.adler = 1 & t$1.wrap), t$1.mode = P, t$1.last = 0, t$1.havedict = 0, t$1.dmax = 32768, t$1.head = null, t$1.hold = 0, t$1.bits = 0, t$1.lencode = t$1.lendyn = new I.Buf32(n), t$1.distcode = t$1.distdyn = new I.Buf32(i), t$1.sane = 1, t$1.back = -1, N) : U;
				}
				function o(e$1) {
					var t$1;
					return e$1 && e$1.state ? ((t$1 = e$1.state).wsize = 0, t$1.whave = 0, t$1.wnext = 0, a(e$1)) : U;
				}
				function h(e$1, t$1) {
					var r$1, n$1;
					return e$1 && e$1.state ? (n$1 = e$1.state, t$1 < 0 ? (r$1 = 0, t$1 = -t$1) : (r$1 = 1 + (t$1 >> 4), t$1 < 48 && (t$1 &= 15)), t$1 && (t$1 < 8 || 15 < t$1) ? U : (null !== n$1.window && n$1.wbits !== t$1 && (n$1.window = null), n$1.wrap = r$1, n$1.wbits = t$1, o(e$1))) : U;
				}
				function u(e$1, t$1) {
					var r$1, n$1;
					return e$1 ? (n$1 = new s(), (e$1.state = n$1).window = null, (r$1 = h(e$1, t$1)) !== N && (e$1.state = null), r$1) : U;
				}
				var l, f, c = !0;
				function j(e$1) {
					if (c) {
						var t$1;
						for (l = new I.Buf32(512), f = new I.Buf32(32), t$1 = 0; t$1 < 144;) e$1.lens[t$1++] = 8;
						for (; t$1 < 256;) e$1.lens[t$1++] = 9;
						for (; t$1 < 280;) e$1.lens[t$1++] = 7;
						for (; t$1 < 288;) e$1.lens[t$1++] = 8;
						for (T(D, e$1.lens, 0, 288, l, 0, e$1.work, { bits: 9 }), t$1 = 0; t$1 < 32;) e$1.lens[t$1++] = 5;
						T(F, e$1.lens, 0, 32, f, 0, e$1.work, { bits: 5 }), c = !1;
					}
					e$1.lencode = l, e$1.lenbits = 9, e$1.distcode = f, e$1.distbits = 5;
				}
				function Z(e$1, t$1, r$1, n$1) {
					var i$1, s$1 = e$1.state;
					return null === s$1.window && (s$1.wsize = 1 << s$1.wbits, s$1.wnext = 0, s$1.whave = 0, s$1.window = new I.Buf8(s$1.wsize)), n$1 >= s$1.wsize ? (I.arraySet(s$1.window, t$1, r$1 - s$1.wsize, s$1.wsize, 0), s$1.wnext = 0, s$1.whave = s$1.wsize) : (n$1 < (i$1 = s$1.wsize - s$1.wnext) && (i$1 = n$1), I.arraySet(s$1.window, t$1, r$1 - n$1, i$1, s$1.wnext), (n$1 -= i$1) ? (I.arraySet(s$1.window, t$1, r$1 - n$1, n$1, 0), s$1.wnext = n$1, s$1.whave = s$1.wsize) : (s$1.wnext += i$1, s$1.wnext === s$1.wsize && (s$1.wnext = 0), s$1.whave < s$1.wsize && (s$1.whave += i$1))), 0;
				}
				r.inflateReset = o, r.inflateReset2 = h, r.inflateResetKeep = a, r.inflateInit = function(e$1) {
					return u(e$1, 15);
				}, r.inflateInit2 = u, r.inflate = function(e$1, t$1) {
					var r$1, n$1, i$1, s$1, a$1, o$1, h$1, u$1, l$1, f$1, c$1, d, p, m, _, g, b, v, y, w, k, x, S, z, C = 0, E = new I.Buf8(4), A = [
						16,
						17,
						18,
						0,
						8,
						7,
						9,
						6,
						10,
						5,
						11,
						4,
						12,
						3,
						13,
						2,
						14,
						1,
						15
					];
					if (!e$1 || !e$1.state || !e$1.output || !e$1.input && 0 !== e$1.avail_in) return U;
					12 === (r$1 = e$1.state).mode && (r$1.mode = 13), a$1 = e$1.next_out, i$1 = e$1.output, h$1 = e$1.avail_out, s$1 = e$1.next_in, n$1 = e$1.input, o$1 = e$1.avail_in, u$1 = r$1.hold, l$1 = r$1.bits, f$1 = o$1, c$1 = h$1, x = N;
					e: for (;;) switch (r$1.mode) {
						case P:
							if (0 === r$1.wrap) {
								r$1.mode = 13;
								break;
							}
							for (; l$1 < 16;) {
								if (0 === o$1) break e;
								o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
							}
							if (2 & r$1.wrap && 35615 === u$1) {
								E[r$1.check = 0] = 255 & u$1, E[1] = u$1 >>> 8 & 255, r$1.check = B(r$1.check, E, 2, 0), l$1 = u$1 = 0, r$1.mode = 2;
								break;
							}
							if (r$1.flags = 0, r$1.head && (r$1.head.done = !1), !(1 & r$1.wrap) || (((255 & u$1) << 8) + (u$1 >> 8)) % 31) {
								e$1.msg = "incorrect header check", r$1.mode = 30;
								break;
							}
							if (8 != (15 & u$1)) {
								e$1.msg = "unknown compression method", r$1.mode = 30;
								break;
							}
							if (l$1 -= 4, k = 8 + (15 & (u$1 >>>= 4)), 0 === r$1.wbits) r$1.wbits = k;
							else if (k > r$1.wbits) {
								e$1.msg = "invalid window size", r$1.mode = 30;
								break;
							}
							r$1.dmax = 1 << k, e$1.adler = r$1.check = 1, r$1.mode = 512 & u$1 ? 10 : 12, l$1 = u$1 = 0;
							break;
						case 2:
							for (; l$1 < 16;) {
								if (0 === o$1) break e;
								o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
							}
							if (r$1.flags = u$1, 8 != (255 & r$1.flags)) {
								e$1.msg = "unknown compression method", r$1.mode = 30;
								break;
							}
							if (57344 & r$1.flags) {
								e$1.msg = "unknown header flags set", r$1.mode = 30;
								break;
							}
							r$1.head && (r$1.head.text = u$1 >> 8 & 1), 512 & r$1.flags && (E[0] = 255 & u$1, E[1] = u$1 >>> 8 & 255, r$1.check = B(r$1.check, E, 2, 0)), l$1 = u$1 = 0, r$1.mode = 3;
						case 3:
							for (; l$1 < 32;) {
								if (0 === o$1) break e;
								o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
							}
							r$1.head && (r$1.head.time = u$1), 512 & r$1.flags && (E[0] = 255 & u$1, E[1] = u$1 >>> 8 & 255, E[2] = u$1 >>> 16 & 255, E[3] = u$1 >>> 24 & 255, r$1.check = B(r$1.check, E, 4, 0)), l$1 = u$1 = 0, r$1.mode = 4;
						case 4:
							for (; l$1 < 16;) {
								if (0 === o$1) break e;
								o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
							}
							r$1.head && (r$1.head.xflags = 255 & u$1, r$1.head.os = u$1 >> 8), 512 & r$1.flags && (E[0] = 255 & u$1, E[1] = u$1 >>> 8 & 255, r$1.check = B(r$1.check, E, 2, 0)), l$1 = u$1 = 0, r$1.mode = 5;
						case 5:
							if (1024 & r$1.flags) {
								for (; l$1 < 16;) {
									if (0 === o$1) break e;
									o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
								}
								r$1.length = u$1, r$1.head && (r$1.head.extra_len = u$1), 512 & r$1.flags && (E[0] = 255 & u$1, E[1] = u$1 >>> 8 & 255, r$1.check = B(r$1.check, E, 2, 0)), l$1 = u$1 = 0;
							} else r$1.head && (r$1.head.extra = null);
							r$1.mode = 6;
						case 6:
							if (1024 & r$1.flags && (o$1 < (d = r$1.length) && (d = o$1), d && (r$1.head && (k = r$1.head.extra_len - r$1.length, r$1.head.extra || (r$1.head.extra = new Array(r$1.head.extra_len)), I.arraySet(r$1.head.extra, n$1, s$1, d, k)), 512 & r$1.flags && (r$1.check = B(r$1.check, n$1, d, s$1)), o$1 -= d, s$1 += d, r$1.length -= d), r$1.length)) break e;
							r$1.length = 0, r$1.mode = 7;
						case 7:
							if (2048 & r$1.flags) {
								if (0 === o$1) break e;
								for (d = 0; k = n$1[s$1 + d++], r$1.head && k && r$1.length < 65536 && (r$1.head.name += String.fromCharCode(k)), k && d < o$1;);
								if (512 & r$1.flags && (r$1.check = B(r$1.check, n$1, d, s$1)), o$1 -= d, s$1 += d, k) break e;
							} else r$1.head && (r$1.head.name = null);
							r$1.length = 0, r$1.mode = 8;
						case 8:
							if (4096 & r$1.flags) {
								if (0 === o$1) break e;
								for (d = 0; k = n$1[s$1 + d++], r$1.head && k && r$1.length < 65536 && (r$1.head.comment += String.fromCharCode(k)), k && d < o$1;);
								if (512 & r$1.flags && (r$1.check = B(r$1.check, n$1, d, s$1)), o$1 -= d, s$1 += d, k) break e;
							} else r$1.head && (r$1.head.comment = null);
							r$1.mode = 9;
						case 9:
							if (512 & r$1.flags) {
								for (; l$1 < 16;) {
									if (0 === o$1) break e;
									o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
								}
								if (u$1 !== (65535 & r$1.check)) {
									e$1.msg = "header crc mismatch", r$1.mode = 30;
									break;
								}
								l$1 = u$1 = 0;
							}
							r$1.head && (r$1.head.hcrc = r$1.flags >> 9 & 1, r$1.head.done = !0), e$1.adler = r$1.check = 0, r$1.mode = 12;
							break;
						case 10:
							for (; l$1 < 32;) {
								if (0 === o$1) break e;
								o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
							}
							e$1.adler = r$1.check = L(u$1), l$1 = u$1 = 0, r$1.mode = 11;
						case 11:
							if (0 === r$1.havedict) return e$1.next_out = a$1, e$1.avail_out = h$1, e$1.next_in = s$1, e$1.avail_in = o$1, r$1.hold = u$1, r$1.bits = l$1, 2;
							e$1.adler = r$1.check = 1, r$1.mode = 12;
						case 12: if (5 === t$1 || 6 === t$1) break e;
						case 13:
							if (r$1.last) {
								u$1 >>>= 7 & l$1, l$1 -= 7 & l$1, r$1.mode = 27;
								break;
							}
							for (; l$1 < 3;) {
								if (0 === o$1) break e;
								o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
							}
							switch (r$1.last = 1 & u$1, l$1 -= 1, 3 & (u$1 >>>= 1)) {
								case 0:
									r$1.mode = 14;
									break;
								case 1:
									if (j(r$1), r$1.mode = 20, 6 !== t$1) break;
									u$1 >>>= 2, l$1 -= 2;
									break e;
								case 2:
									r$1.mode = 17;
									break;
								case 3: e$1.msg = "invalid block type", r$1.mode = 30;
							}
							u$1 >>>= 2, l$1 -= 2;
							break;
						case 14:
							for (u$1 >>>= 7 & l$1, l$1 -= 7 & l$1; l$1 < 32;) {
								if (0 === o$1) break e;
								o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
							}
							if ((65535 & u$1) != (u$1 >>> 16 ^ 65535)) {
								e$1.msg = "invalid stored block lengths", r$1.mode = 30;
								break;
							}
							if (r$1.length = 65535 & u$1, l$1 = u$1 = 0, r$1.mode = 15, 6 === t$1) break e;
						case 15: r$1.mode = 16;
						case 16:
							if (d = r$1.length) {
								if (o$1 < d && (d = o$1), h$1 < d && (d = h$1), 0 === d) break e;
								I.arraySet(i$1, n$1, s$1, d, a$1), o$1 -= d, s$1 += d, h$1 -= d, a$1 += d, r$1.length -= d;
								break;
							}
							r$1.mode = 12;
							break;
						case 17:
							for (; l$1 < 14;) {
								if (0 === o$1) break e;
								o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
							}
							if (r$1.nlen = 257 + (31 & u$1), u$1 >>>= 5, l$1 -= 5, r$1.ndist = 1 + (31 & u$1), u$1 >>>= 5, l$1 -= 5, r$1.ncode = 4 + (15 & u$1), u$1 >>>= 4, l$1 -= 4, 286 < r$1.nlen || 30 < r$1.ndist) {
								e$1.msg = "too many length or distance symbols", r$1.mode = 30;
								break;
							}
							r$1.have = 0, r$1.mode = 18;
						case 18:
							for (; r$1.have < r$1.ncode;) {
								for (; l$1 < 3;) {
									if (0 === o$1) break e;
									o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
								}
								r$1.lens[A[r$1.have++]] = 7 & u$1, u$1 >>>= 3, l$1 -= 3;
							}
							for (; r$1.have < 19;) r$1.lens[A[r$1.have++]] = 0;
							if (r$1.lencode = r$1.lendyn, r$1.lenbits = 7, S = { bits: r$1.lenbits }, x = T(0, r$1.lens, 0, 19, r$1.lencode, 0, r$1.work, S), r$1.lenbits = S.bits, x) {
								e$1.msg = "invalid code lengths set", r$1.mode = 30;
								break;
							}
							r$1.have = 0, r$1.mode = 19;
						case 19:
							for (; r$1.have < r$1.nlen + r$1.ndist;) {
								for (; g = (C = r$1.lencode[u$1 & (1 << r$1.lenbits) - 1]) >>> 16 & 255, b = 65535 & C, !((_ = C >>> 24) <= l$1);) {
									if (0 === o$1) break e;
									o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
								}
								if (b < 16) u$1 >>>= _, l$1 -= _, r$1.lens[r$1.have++] = b;
								else {
									if (16 === b) {
										for (z = _ + 2; l$1 < z;) {
											if (0 === o$1) break e;
											o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
										}
										if (u$1 >>>= _, l$1 -= _, 0 === r$1.have) {
											e$1.msg = "invalid bit length repeat", r$1.mode = 30;
											break;
										}
										k = r$1.lens[r$1.have - 1], d = 3 + (3 & u$1), u$1 >>>= 2, l$1 -= 2;
									} else if (17 === b) {
										for (z = _ + 3; l$1 < z;) {
											if (0 === o$1) break e;
											o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
										}
										l$1 -= _, k = 0, d = 3 + (7 & (u$1 >>>= _)), u$1 >>>= 3, l$1 -= 3;
									} else {
										for (z = _ + 7; l$1 < z;) {
											if (0 === o$1) break e;
											o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
										}
										l$1 -= _, k = 0, d = 11 + (127 & (u$1 >>>= _)), u$1 >>>= 7, l$1 -= 7;
									}
									if (r$1.have + d > r$1.nlen + r$1.ndist) {
										e$1.msg = "invalid bit length repeat", r$1.mode = 30;
										break;
									}
									for (; d--;) r$1.lens[r$1.have++] = k;
								}
							}
							if (30 === r$1.mode) break;
							if (0 === r$1.lens[256]) {
								e$1.msg = "invalid code -- missing end-of-block", r$1.mode = 30;
								break;
							}
							if (r$1.lenbits = 9, S = { bits: r$1.lenbits }, x = T(D, r$1.lens, 0, r$1.nlen, r$1.lencode, 0, r$1.work, S), r$1.lenbits = S.bits, x) {
								e$1.msg = "invalid literal/lengths set", r$1.mode = 30;
								break;
							}
							if (r$1.distbits = 6, r$1.distcode = r$1.distdyn, S = { bits: r$1.distbits }, x = T(F, r$1.lens, r$1.nlen, r$1.ndist, r$1.distcode, 0, r$1.work, S), r$1.distbits = S.bits, x) {
								e$1.msg = "invalid distances set", r$1.mode = 30;
								break;
							}
							if (r$1.mode = 20, 6 === t$1) break e;
						case 20: r$1.mode = 21;
						case 21:
							if (6 <= o$1 && 258 <= h$1) {
								e$1.next_out = a$1, e$1.avail_out = h$1, e$1.next_in = s$1, e$1.avail_in = o$1, r$1.hold = u$1, r$1.bits = l$1, R(e$1, c$1), a$1 = e$1.next_out, i$1 = e$1.output, h$1 = e$1.avail_out, s$1 = e$1.next_in, n$1 = e$1.input, o$1 = e$1.avail_in, u$1 = r$1.hold, l$1 = r$1.bits, 12 === r$1.mode && (r$1.back = -1);
								break;
							}
							for (r$1.back = 0; g = (C = r$1.lencode[u$1 & (1 << r$1.lenbits) - 1]) >>> 16 & 255, b = 65535 & C, !((_ = C >>> 24) <= l$1);) {
								if (0 === o$1) break e;
								o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
							}
							if (g && 0 == (240 & g)) {
								for (v = _, y = g, w = b; g = (C = r$1.lencode[w + ((u$1 & (1 << v + y) - 1) >> v)]) >>> 16 & 255, b = 65535 & C, !(v + (_ = C >>> 24) <= l$1);) {
									if (0 === o$1) break e;
									o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
								}
								u$1 >>>= v, l$1 -= v, r$1.back += v;
							}
							if (u$1 >>>= _, l$1 -= _, r$1.back += _, r$1.length = b, 0 === g) {
								r$1.mode = 26;
								break;
							}
							if (32 & g) {
								r$1.back = -1, r$1.mode = 12;
								break;
							}
							if (64 & g) {
								e$1.msg = "invalid literal/length code", r$1.mode = 30;
								break;
							}
							r$1.extra = 15 & g, r$1.mode = 22;
						case 22:
							if (r$1.extra) {
								for (z = r$1.extra; l$1 < z;) {
									if (0 === o$1) break e;
									o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
								}
								r$1.length += u$1 & (1 << r$1.extra) - 1, u$1 >>>= r$1.extra, l$1 -= r$1.extra, r$1.back += r$1.extra;
							}
							r$1.was = r$1.length, r$1.mode = 23;
						case 23:
							for (; g = (C = r$1.distcode[u$1 & (1 << r$1.distbits) - 1]) >>> 16 & 255, b = 65535 & C, !((_ = C >>> 24) <= l$1);) {
								if (0 === o$1) break e;
								o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
							}
							if (0 == (240 & g)) {
								for (v = _, y = g, w = b; g = (C = r$1.distcode[w + ((u$1 & (1 << v + y) - 1) >> v)]) >>> 16 & 255, b = 65535 & C, !(v + (_ = C >>> 24) <= l$1);) {
									if (0 === o$1) break e;
									o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
								}
								u$1 >>>= v, l$1 -= v, r$1.back += v;
							}
							if (u$1 >>>= _, l$1 -= _, r$1.back += _, 64 & g) {
								e$1.msg = "invalid distance code", r$1.mode = 30;
								break;
							}
							r$1.offset = b, r$1.extra = 15 & g, r$1.mode = 24;
						case 24:
							if (r$1.extra) {
								for (z = r$1.extra; l$1 < z;) {
									if (0 === o$1) break e;
									o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
								}
								r$1.offset += u$1 & (1 << r$1.extra) - 1, u$1 >>>= r$1.extra, l$1 -= r$1.extra, r$1.back += r$1.extra;
							}
							if (r$1.offset > r$1.dmax) {
								e$1.msg = "invalid distance too far back", r$1.mode = 30;
								break;
							}
							r$1.mode = 25;
						case 25:
							if (0 === h$1) break e;
							if (d = c$1 - h$1, r$1.offset > d) {
								if ((d = r$1.offset - d) > r$1.whave && r$1.sane) {
									e$1.msg = "invalid distance too far back", r$1.mode = 30;
									break;
								}
								p = d > r$1.wnext ? (d -= r$1.wnext, r$1.wsize - d) : r$1.wnext - d, d > r$1.length && (d = r$1.length), m = r$1.window;
							} else m = i$1, p = a$1 - r$1.offset, d = r$1.length;
							for (h$1 < d && (d = h$1), h$1 -= d, r$1.length -= d; i$1[a$1++] = m[p++], --d;);
							0 === r$1.length && (r$1.mode = 21);
							break;
						case 26:
							if (0 === h$1) break e;
							i$1[a$1++] = r$1.length, h$1--, r$1.mode = 21;
							break;
						case 27:
							if (r$1.wrap) {
								for (; l$1 < 32;) {
									if (0 === o$1) break e;
									o$1--, u$1 |= n$1[s$1++] << l$1, l$1 += 8;
								}
								if (c$1 -= h$1, e$1.total_out += c$1, r$1.total += c$1, c$1 && (e$1.adler = r$1.check = r$1.flags ? B(r$1.check, i$1, c$1, a$1 - c$1) : O(r$1.check, i$1, c$1, a$1 - c$1)), c$1 = h$1, (r$1.flags ? u$1 : L(u$1)) !== r$1.check) {
									e$1.msg = "incorrect data check", r$1.mode = 30;
									break;
								}
								l$1 = u$1 = 0;
							}
							r$1.mode = 28;
						case 28:
							if (r$1.wrap && r$1.flags) {
								for (; l$1 < 32;) {
									if (0 === o$1) break e;
									o$1--, u$1 += n$1[s$1++] << l$1, l$1 += 8;
								}
								if (u$1 !== (4294967295 & r$1.total)) {
									e$1.msg = "incorrect length check", r$1.mode = 30;
									break;
								}
								l$1 = u$1 = 0;
							}
							r$1.mode = 29;
						case 29:
							x = 1;
							break e;
						case 30:
							x = -3;
							break e;
						case 31: return -4;
						case 32:
						default: return U;
					}
					return e$1.next_out = a$1, e$1.avail_out = h$1, e$1.next_in = s$1, e$1.avail_in = o$1, r$1.hold = u$1, r$1.bits = l$1, (r$1.wsize || c$1 !== e$1.avail_out && r$1.mode < 30 && (r$1.mode < 27 || 4 !== t$1)) && Z(e$1, e$1.output, e$1.next_out, c$1 - e$1.avail_out) ? (r$1.mode = 31, -4) : (f$1 -= e$1.avail_in, c$1 -= e$1.avail_out, e$1.total_in += f$1, e$1.total_out += c$1, r$1.total += c$1, r$1.wrap && c$1 && (e$1.adler = r$1.check = r$1.flags ? B(r$1.check, i$1, c$1, e$1.next_out - c$1) : O(r$1.check, i$1, c$1, e$1.next_out - c$1)), e$1.data_type = r$1.bits + (r$1.last ? 64 : 0) + (12 === r$1.mode ? 128 : 0) + (20 === r$1.mode || 15 === r$1.mode ? 256 : 0), (0 == f$1 && 0 === c$1 || 4 === t$1) && x === N && (x = -5), x);
				}, r.inflateEnd = function(e$1) {
					if (!e$1 || !e$1.state) return U;
					var t$1 = e$1.state;
					return t$1.window && (t$1.window = null), e$1.state = null, N;
				}, r.inflateGetHeader = function(e$1, t$1) {
					var r$1;
					return e$1 && e$1.state ? 0 == (2 & (r$1 = e$1.state).wrap) ? U : ((r$1.head = t$1).done = !1, N) : U;
				}, r.inflateSetDictionary = function(e$1, t$1) {
					var r$1, n$1 = t$1.length;
					return e$1 && e$1.state ? 0 !== (r$1 = e$1.state).wrap && 11 !== r$1.mode ? U : 11 === r$1.mode && O(1, t$1, n$1, 0) !== r$1.check ? -3 : Z(e$1, t$1, n$1, n$1) ? (r$1.mode = 31, -4) : (r$1.havedict = 1, N) : U;
				}, r.inflateInfo = "pako inflate (from Nodeca project)";
			}, {
				"../utils/common": 41,
				"./adler32": 43,
				"./crc32": 45,
				"./inffast": 48,
				"./inftrees": 50
			}],
			50: [function(e, t, r) {
				var D = e("../utils/common"), F = [
					3,
					4,
					5,
					6,
					7,
					8,
					9,
					10,
					11,
					13,
					15,
					17,
					19,
					23,
					27,
					31,
					35,
					43,
					51,
					59,
					67,
					83,
					99,
					115,
					131,
					163,
					195,
					227,
					258,
					0,
					0
				], N = [
					16,
					16,
					16,
					16,
					16,
					16,
					16,
					16,
					17,
					17,
					17,
					17,
					18,
					18,
					18,
					18,
					19,
					19,
					19,
					19,
					20,
					20,
					20,
					20,
					21,
					21,
					21,
					21,
					16,
					72,
					78
				], U = [
					1,
					2,
					3,
					4,
					5,
					7,
					9,
					13,
					17,
					25,
					33,
					49,
					65,
					97,
					129,
					193,
					257,
					385,
					513,
					769,
					1025,
					1537,
					2049,
					3073,
					4097,
					6145,
					8193,
					12289,
					16385,
					24577,
					0,
					0
				], P = [
					16,
					16,
					16,
					16,
					17,
					17,
					18,
					18,
					19,
					19,
					20,
					20,
					21,
					21,
					22,
					22,
					23,
					23,
					24,
					24,
					25,
					25,
					26,
					26,
					27,
					27,
					28,
					28,
					29,
					29,
					64,
					64
				];
				t.exports = function(e$1, t$1, r$1, n, i, s, a, o) {
					var h, u, l, f, c, d, p, m, _, g = o.bits, b = 0, v = 0, y = 0, w = 0, k = 0, x = 0, S = 0, z = 0, C = 0, E = 0, A = null, I = 0, O = new D.Buf16(16), B = new D.Buf16(16), R = null, T = 0;
					for (b = 0; b <= 15; b++) O[b] = 0;
					for (v = 0; v < n; v++) O[t$1[r$1 + v]]++;
					for (k = g, w = 15; 1 <= w && 0 === O[w]; w--);
					if (w < k && (k = w), 0 === w) return i[s++] = 20971520, i[s++] = 20971520, o.bits = 1, 0;
					for (y = 1; y < w && 0 === O[y]; y++);
					for (k < y && (k = y), b = z = 1; b <= 15; b++) if (z <<= 1, (z -= O[b]) < 0) return -1;
					if (0 < z && (0 === e$1 || 1 !== w)) return -1;
					for (B[1] = 0, b = 1; b < 15; b++) B[b + 1] = B[b] + O[b];
					for (v = 0; v < n; v++) 0 !== t$1[r$1 + v] && (a[B[t$1[r$1 + v]]++] = v);
					if (d = 0 === e$1 ? (A = R = a, 19) : 1 === e$1 ? (A = F, I -= 257, R = N, T -= 257, 256) : (A = U, R = P, -1), b = y, c = s, S = v = E = 0, l = -1, f = (C = 1 << (x = k)) - 1, 1 === e$1 && 852 < C || 2 === e$1 && 592 < C) return 1;
					for (;;) {
						for (p = b - S, _ = a[v] < d ? (m = 0, a[v]) : a[v] > d ? (m = R[T + a[v]], A[I + a[v]]) : (m = 96, 0), h = 1 << b - S, y = u = 1 << x; i[c + (E >> S) + (u -= h)] = p << 24 | m << 16 | _ | 0, 0 !== u;);
						for (h = 1 << b - 1; E & h;) h >>= 1;
						if (0 !== h ? (E &= h - 1, E += h) : E = 0, v++, 0 == --O[b]) {
							if (b === w) break;
							b = t$1[r$1 + a[v]];
						}
						if (k < b && (E & f) !== l) {
							for (0 === S && (S = k), c += y, z = 1 << (x = b - S); x + S < w && !((z -= O[x + S]) <= 0);) x++, z <<= 1;
							if (C += 1 << x, 1 === e$1 && 852 < C || 2 === e$1 && 592 < C) return 1;
							i[l = E & f] = k << 24 | x << 16 | c - s | 0;
						}
					}
					return 0 !== E && (i[c + E] = b - S << 24 | 4194304), o.bits = k, 0;
				};
			}, { "../utils/common": 41 }],
			51: [function(e, t, r) {
				t.exports = {
					2: "need dictionary",
					1: "stream end",
					0: "",
					"-1": "file error",
					"-2": "stream error",
					"-3": "data error",
					"-4": "insufficient memory",
					"-5": "buffer error",
					"-6": "incompatible version"
				};
			}, {}],
			52: [function(e, t, r) {
				var i = e("../utils/common"), o = 0, h = 1;
				function n(e$1) {
					for (var t$1 = e$1.length; 0 <= --t$1;) e$1[t$1] = 0;
				}
				var s = 0, a = 29, u = 256, l = u + 1 + a, f = 30, c = 19, _ = 2 * l + 1, g = 15, d = 16, p = 7, m = 256, b = 16, v = 17, y = 18, w = [
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					1,
					1,
					1,
					1,
					2,
					2,
					2,
					2,
					3,
					3,
					3,
					3,
					4,
					4,
					4,
					4,
					5,
					5,
					5,
					5,
					0
				], k = [
					0,
					0,
					0,
					0,
					1,
					1,
					2,
					2,
					3,
					3,
					4,
					4,
					5,
					5,
					6,
					6,
					7,
					7,
					8,
					8,
					9,
					9,
					10,
					10,
					11,
					11,
					12,
					12,
					13,
					13
				], x = [
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					0,
					2,
					3,
					7
				], S = [
					16,
					17,
					18,
					0,
					8,
					7,
					9,
					6,
					10,
					5,
					11,
					4,
					12,
					3,
					13,
					2,
					14,
					1,
					15
				], z = new Array(2 * (l + 2));
				n(z);
				var C = new Array(2 * f);
				n(C);
				var E = new Array(512);
				n(E);
				var A = new Array(256);
				n(A);
				var I = new Array(a);
				n(I);
				var O, B, R, T = new Array(f);
				function D(e$1, t$1, r$1, n$1, i$1) {
					this.static_tree = e$1, this.extra_bits = t$1, this.extra_base = r$1, this.elems = n$1, this.max_length = i$1, this.has_stree = e$1 && e$1.length;
				}
				function F(e$1, t$1) {
					this.dyn_tree = e$1, this.max_code = 0, this.stat_desc = t$1;
				}
				function N(e$1) {
					return e$1 < 256 ? E[e$1] : E[256 + (e$1 >>> 7)];
				}
				function U(e$1, t$1) {
					e$1.pending_buf[e$1.pending++] = 255 & t$1, e$1.pending_buf[e$1.pending++] = t$1 >>> 8 & 255;
				}
				function P(e$1, t$1, r$1) {
					e$1.bi_valid > d - r$1 ? (e$1.bi_buf |= t$1 << e$1.bi_valid & 65535, U(e$1, e$1.bi_buf), e$1.bi_buf = t$1 >> d - e$1.bi_valid, e$1.bi_valid += r$1 - d) : (e$1.bi_buf |= t$1 << e$1.bi_valid & 65535, e$1.bi_valid += r$1);
				}
				function L(e$1, t$1, r$1) {
					P(e$1, r$1[2 * t$1], r$1[2 * t$1 + 1]);
				}
				function j(e$1, t$1) {
					for (var r$1 = 0; r$1 |= 1 & e$1, e$1 >>>= 1, r$1 <<= 1, 0 < --t$1;);
					return r$1 >>> 1;
				}
				function Z(e$1, t$1, r$1) {
					var n$1, i$1, s$1 = new Array(g + 1), a$1 = 0;
					for (n$1 = 1; n$1 <= g; n$1++) s$1[n$1] = a$1 = a$1 + r$1[n$1 - 1] << 1;
					for (i$1 = 0; i$1 <= t$1; i$1++) {
						var o$1 = e$1[2 * i$1 + 1];
						0 !== o$1 && (e$1[2 * i$1] = j(s$1[o$1]++, o$1));
					}
				}
				function W(e$1) {
					var t$1;
					for (t$1 = 0; t$1 < l; t$1++) e$1.dyn_ltree[2 * t$1] = 0;
					for (t$1 = 0; t$1 < f; t$1++) e$1.dyn_dtree[2 * t$1] = 0;
					for (t$1 = 0; t$1 < c; t$1++) e$1.bl_tree[2 * t$1] = 0;
					e$1.dyn_ltree[2 * m] = 1, e$1.opt_len = e$1.static_len = 0, e$1.last_lit = e$1.matches = 0;
				}
				function M(e$1) {
					8 < e$1.bi_valid ? U(e$1, e$1.bi_buf) : 0 < e$1.bi_valid && (e$1.pending_buf[e$1.pending++] = e$1.bi_buf), e$1.bi_buf = 0, e$1.bi_valid = 0;
				}
				function H(e$1, t$1, r$1, n$1) {
					var i$1 = 2 * t$1, s$1 = 2 * r$1;
					return e$1[i$1] < e$1[s$1] || e$1[i$1] === e$1[s$1] && n$1[t$1] <= n$1[r$1];
				}
				function G(e$1, t$1, r$1) {
					for (var n$1 = e$1.heap[r$1], i$1 = r$1 << 1; i$1 <= e$1.heap_len && (i$1 < e$1.heap_len && H(t$1, e$1.heap[i$1 + 1], e$1.heap[i$1], e$1.depth) && i$1++, !H(t$1, n$1, e$1.heap[i$1], e$1.depth));) e$1.heap[r$1] = e$1.heap[i$1], r$1 = i$1, i$1 <<= 1;
					e$1.heap[r$1] = n$1;
				}
				function K(e$1, t$1, r$1) {
					var n$1, i$1, s$1, a$1, o$1 = 0;
					if (0 !== e$1.last_lit) for (; n$1 = e$1.pending_buf[e$1.d_buf + 2 * o$1] << 8 | e$1.pending_buf[e$1.d_buf + 2 * o$1 + 1], i$1 = e$1.pending_buf[e$1.l_buf + o$1], o$1++, 0 === n$1 ? L(e$1, i$1, t$1) : (L(e$1, (s$1 = A[i$1]) + u + 1, t$1), 0 !== (a$1 = w[s$1]) && P(e$1, i$1 -= I[s$1], a$1), L(e$1, s$1 = N(--n$1), r$1), 0 !== (a$1 = k[s$1]) && P(e$1, n$1 -= T[s$1], a$1)), o$1 < e$1.last_lit;);
					L(e$1, m, t$1);
				}
				function Y(e$1, t$1) {
					var r$1, n$1, i$1, s$1 = t$1.dyn_tree, a$1 = t$1.stat_desc.static_tree, o$1 = t$1.stat_desc.has_stree, h$1 = t$1.stat_desc.elems, u$1 = -1;
					for (e$1.heap_len = 0, e$1.heap_max = _, r$1 = 0; r$1 < h$1; r$1++) 0 !== s$1[2 * r$1] ? (e$1.heap[++e$1.heap_len] = u$1 = r$1, e$1.depth[r$1] = 0) : s$1[2 * r$1 + 1] = 0;
					for (; e$1.heap_len < 2;) s$1[2 * (i$1 = e$1.heap[++e$1.heap_len] = u$1 < 2 ? ++u$1 : 0)] = 1, e$1.depth[i$1] = 0, e$1.opt_len--, o$1 && (e$1.static_len -= a$1[2 * i$1 + 1]);
					for (t$1.max_code = u$1, r$1 = e$1.heap_len >> 1; 1 <= r$1; r$1--) G(e$1, s$1, r$1);
					for (i$1 = h$1; r$1 = e$1.heap[1], e$1.heap[1] = e$1.heap[e$1.heap_len--], G(e$1, s$1, 1), n$1 = e$1.heap[1], e$1.heap[--e$1.heap_max] = r$1, e$1.heap[--e$1.heap_max] = n$1, s$1[2 * i$1] = s$1[2 * r$1] + s$1[2 * n$1], e$1.depth[i$1] = (e$1.depth[r$1] >= e$1.depth[n$1] ? e$1.depth[r$1] : e$1.depth[n$1]) + 1, s$1[2 * r$1 + 1] = s$1[2 * n$1 + 1] = i$1, e$1.heap[1] = i$1++, G(e$1, s$1, 1), 2 <= e$1.heap_len;);
					e$1.heap[--e$1.heap_max] = e$1.heap[1], function(e$2, t$2) {
						var r$2, n$2, i$2, s$2, a$2, o$2, h$2 = t$2.dyn_tree, u$2 = t$2.max_code, l$1 = t$2.stat_desc.static_tree, f$1 = t$2.stat_desc.has_stree, c$1 = t$2.stat_desc.extra_bits, d$1 = t$2.stat_desc.extra_base, p$1 = t$2.stat_desc.max_length, m$1 = 0;
						for (s$2 = 0; s$2 <= g; s$2++) e$2.bl_count[s$2] = 0;
						for (h$2[2 * e$2.heap[e$2.heap_max] + 1] = 0, r$2 = e$2.heap_max + 1; r$2 < _; r$2++) p$1 < (s$2 = h$2[2 * h$2[2 * (n$2 = e$2.heap[r$2]) + 1] + 1] + 1) && (s$2 = p$1, m$1++), h$2[2 * n$2 + 1] = s$2, u$2 < n$2 || (e$2.bl_count[s$2]++, a$2 = 0, d$1 <= n$2 && (a$2 = c$1[n$2 - d$1]), o$2 = h$2[2 * n$2], e$2.opt_len += o$2 * (s$2 + a$2), f$1 && (e$2.static_len += o$2 * (l$1[2 * n$2 + 1] + a$2)));
						if (0 !== m$1) {
							do {
								for (s$2 = p$1 - 1; 0 === e$2.bl_count[s$2];) s$2--;
								e$2.bl_count[s$2]--, e$2.bl_count[s$2 + 1] += 2, e$2.bl_count[p$1]--, m$1 -= 2;
							} while (0 < m$1);
							for (s$2 = p$1; 0 !== s$2; s$2--) for (n$2 = e$2.bl_count[s$2]; 0 !== n$2;) u$2 < (i$2 = e$2.heap[--r$2]) || (h$2[2 * i$2 + 1] !== s$2 && (e$2.opt_len += (s$2 - h$2[2 * i$2 + 1]) * h$2[2 * i$2], h$2[2 * i$2 + 1] = s$2), n$2--);
						}
					}(e$1, t$1), Z(s$1, u$1, e$1.bl_count);
				}
				function X(e$1, t$1, r$1) {
					var n$1, i$1, s$1 = -1, a$1 = t$1[1], o$1 = 0, h$1 = 7, u$1 = 4;
					for (0 === a$1 && (h$1 = 138, u$1 = 3), t$1[2 * (r$1 + 1) + 1] = 65535, n$1 = 0; n$1 <= r$1; n$1++) i$1 = a$1, a$1 = t$1[2 * (n$1 + 1) + 1], ++o$1 < h$1 && i$1 === a$1 || (o$1 < u$1 ? e$1.bl_tree[2 * i$1] += o$1 : 0 !== i$1 ? (i$1 !== s$1 && e$1.bl_tree[2 * i$1]++, e$1.bl_tree[2 * b]++) : o$1 <= 10 ? e$1.bl_tree[2 * v]++ : e$1.bl_tree[2 * y]++, s$1 = i$1, u$1 = (o$1 = 0) === a$1 ? (h$1 = 138, 3) : i$1 === a$1 ? (h$1 = 6, 3) : (h$1 = 7, 4));
				}
				function V(e$1, t$1, r$1) {
					var n$1, i$1, s$1 = -1, a$1 = t$1[1], o$1 = 0, h$1 = 7, u$1 = 4;
					for (0 === a$1 && (h$1 = 138, u$1 = 3), n$1 = 0; n$1 <= r$1; n$1++) if (i$1 = a$1, a$1 = t$1[2 * (n$1 + 1) + 1], !(++o$1 < h$1 && i$1 === a$1)) {
						if (o$1 < u$1) for (; L(e$1, i$1, e$1.bl_tree), 0 != --o$1;);
						else 0 !== i$1 ? (i$1 !== s$1 && (L(e$1, i$1, e$1.bl_tree), o$1--), L(e$1, b, e$1.bl_tree), P(e$1, o$1 - 3, 2)) : o$1 <= 10 ? (L(e$1, v, e$1.bl_tree), P(e$1, o$1 - 3, 3)) : (L(e$1, y, e$1.bl_tree), P(e$1, o$1 - 11, 7));
						s$1 = i$1, u$1 = (o$1 = 0) === a$1 ? (h$1 = 138, 3) : i$1 === a$1 ? (h$1 = 6, 3) : (h$1 = 7, 4);
					}
				}
				n(T);
				var q = !1;
				function J(e$1, t$1, r$1, n$1) {
					P(e$1, (s << 1) + (n$1 ? 1 : 0), 3), function(e$2, t$2, r$2, n$2) {
						M(e$2), n$2 && (U(e$2, r$2), U(e$2, ~r$2)), i.arraySet(e$2.pending_buf, e$2.window, t$2, r$2, e$2.pending), e$2.pending += r$2;
					}(e$1, t$1, r$1, !0);
				}
				r._tr_init = function(e$1) {
					q || (function() {
						var e$2, t$1, r$1, n$1, i$1, s$1 = new Array(g + 1);
						for (n$1 = r$1 = 0; n$1 < a - 1; n$1++) for (I[n$1] = r$1, e$2 = 0; e$2 < 1 << w[n$1]; e$2++) A[r$1++] = n$1;
						for (A[r$1 - 1] = n$1, n$1 = i$1 = 0; n$1 < 16; n$1++) for (T[n$1] = i$1, e$2 = 0; e$2 < 1 << k[n$1]; e$2++) E[i$1++] = n$1;
						for (i$1 >>= 7; n$1 < f; n$1++) for (T[n$1] = i$1 << 7, e$2 = 0; e$2 < 1 << k[n$1] - 7; e$2++) E[256 + i$1++] = n$1;
						for (t$1 = 0; t$1 <= g; t$1++) s$1[t$1] = 0;
						for (e$2 = 0; e$2 <= 143;) z[2 * e$2 + 1] = 8, e$2++, s$1[8]++;
						for (; e$2 <= 255;) z[2 * e$2 + 1] = 9, e$2++, s$1[9]++;
						for (; e$2 <= 279;) z[2 * e$2 + 1] = 7, e$2++, s$1[7]++;
						for (; e$2 <= 287;) z[2 * e$2 + 1] = 8, e$2++, s$1[8]++;
						for (Z(z, l + 1, s$1), e$2 = 0; e$2 < f; e$2++) C[2 * e$2 + 1] = 5, C[2 * e$2] = j(e$2, 5);
						O = new D(z, w, u + 1, l, g), B = new D(C, k, 0, f, g), R = new D(new Array(0), x, 0, c, p);
					}(), q = !0), e$1.l_desc = new F(e$1.dyn_ltree, O), e$1.d_desc = new F(e$1.dyn_dtree, B), e$1.bl_desc = new F(e$1.bl_tree, R), e$1.bi_buf = 0, e$1.bi_valid = 0, W(e$1);
				}, r._tr_stored_block = J, r._tr_flush_block = function(e$1, t$1, r$1, n$1) {
					var i$1, s$1, a$1 = 0;
					0 < e$1.level ? (2 === e$1.strm.data_type && (e$1.strm.data_type = function(e$2) {
						var t$2, r$2 = 4093624447;
						for (t$2 = 0; t$2 <= 31; t$2++, r$2 >>>= 1) if (1 & r$2 && 0 !== e$2.dyn_ltree[2 * t$2]) return o;
						if (0 !== e$2.dyn_ltree[18] || 0 !== e$2.dyn_ltree[20] || 0 !== e$2.dyn_ltree[26]) return h;
						for (t$2 = 32; t$2 < u; t$2++) if (0 !== e$2.dyn_ltree[2 * t$2]) return h;
						return o;
					}(e$1)), Y(e$1, e$1.l_desc), Y(e$1, e$1.d_desc), a$1 = function(e$2) {
						var t$2;
						for (X(e$2, e$2.dyn_ltree, e$2.l_desc.max_code), X(e$2, e$2.dyn_dtree, e$2.d_desc.max_code), Y(e$2, e$2.bl_desc), t$2 = c - 1; 3 <= t$2 && 0 === e$2.bl_tree[2 * S[t$2] + 1]; t$2--);
						return e$2.opt_len += 3 * (t$2 + 1) + 5 + 5 + 4, t$2;
					}(e$1), i$1 = e$1.opt_len + 3 + 7 >>> 3, (s$1 = e$1.static_len + 3 + 7 >>> 3) <= i$1 && (i$1 = s$1)) : i$1 = s$1 = r$1 + 5, r$1 + 4 <= i$1 && -1 !== t$1 ? J(e$1, t$1, r$1, n$1) : 4 === e$1.strategy || s$1 === i$1 ? (P(e$1, 2 + (n$1 ? 1 : 0), 3), K(e$1, z, C)) : (P(e$1, 4 + (n$1 ? 1 : 0), 3), function(e$2, t$2, r$2, n$2) {
						var i$2;
						for (P(e$2, t$2 - 257, 5), P(e$2, r$2 - 1, 5), P(e$2, n$2 - 4, 4), i$2 = 0; i$2 < n$2; i$2++) P(e$2, e$2.bl_tree[2 * S[i$2] + 1], 3);
						V(e$2, e$2.dyn_ltree, t$2 - 1), V(e$2, e$2.dyn_dtree, r$2 - 1);
					}(e$1, e$1.l_desc.max_code + 1, e$1.d_desc.max_code + 1, a$1 + 1), K(e$1, e$1.dyn_ltree, e$1.dyn_dtree)), W(e$1), n$1 && M(e$1);
				}, r._tr_tally = function(e$1, t$1, r$1) {
					return e$1.pending_buf[e$1.d_buf + 2 * e$1.last_lit] = t$1 >>> 8 & 255, e$1.pending_buf[e$1.d_buf + 2 * e$1.last_lit + 1] = 255 & t$1, e$1.pending_buf[e$1.l_buf + e$1.last_lit] = 255 & r$1, e$1.last_lit++, 0 === t$1 ? e$1.dyn_ltree[2 * r$1]++ : (e$1.matches++, t$1--, e$1.dyn_ltree[2 * (A[r$1] + u + 1)]++, e$1.dyn_dtree[2 * N(t$1)]++), e$1.last_lit === e$1.lit_bufsize - 1;
				}, r._tr_align = function(e$1) {
					P(e$1, 2, 3), L(e$1, m, z), function(e$2) {
						16 === e$2.bi_valid ? (U(e$2, e$2.bi_buf), e$2.bi_buf = 0, e$2.bi_valid = 0) : 8 <= e$2.bi_valid && (e$2.pending_buf[e$2.pending++] = 255 & e$2.bi_buf, e$2.bi_buf >>= 8, e$2.bi_valid -= 8);
					}(e$1);
				};
			}, { "../utils/common": 41 }],
			53: [function(e, t, r) {
				t.exports = function() {
					this.input = null, this.next_in = 0, this.avail_in = 0, this.total_in = 0, this.output = null, this.next_out = 0, this.avail_out = 0, this.total_out = 0, this.msg = "", this.state = null, this.data_type = 2, this.adler = 0;
				};
			}, {}],
			54: [function(e, t, r) {
				(function(e$1) {
					(function(r$1, n) {
						if (!r$1.setImmediate) {
							var i, s, t$1, a, o = 1, h = {}, u = !1, l = r$1.document, e$2 = Object.getPrototypeOf && Object.getPrototypeOf(r$1);
							e$2 = e$2 && e$2.setTimeout ? e$2 : r$1, i = "[object process]" === {}.toString.call(r$1.process) ? function(e$3) {
								process.nextTick(function() {
									c(e$3);
								});
							} : function() {
								if (r$1.postMessage && !r$1.importScripts) {
									var e$3 = !0, t$2 = r$1.onmessage;
									return r$1.onmessage = function() {
										e$3 = !1;
									}, r$1.postMessage("", "*"), r$1.onmessage = t$2, e$3;
								}
							}() ? (a = "setImmediate$" + Math.random() + "$", r$1.addEventListener ? r$1.addEventListener("message", d, !1) : r$1.attachEvent("onmessage", d), function(e$3) {
								r$1.postMessage(a + e$3, "*");
							}) : r$1.MessageChannel ? ((t$1 = new MessageChannel()).port1.onmessage = function(e$3) {
								c(e$3.data);
							}, function(e$3) {
								t$1.port2.postMessage(e$3);
							}) : l && "onreadystatechange" in l.createElement("script") ? (s = l.documentElement, function(e$3) {
								var t$2 = l.createElement("script");
								t$2.onreadystatechange = function() {
									c(e$3), t$2.onreadystatechange = null, s.removeChild(t$2), t$2 = null;
								}, s.appendChild(t$2);
							}) : function(e$3) {
								setTimeout(c, 0, e$3);
							}, e$2.setImmediate = function(e$3) {
								"function" != typeof e$3 && (e$3 = new Function("" + e$3));
								for (var t$2 = new Array(arguments.length - 1), r$2 = 0; r$2 < t$2.length; r$2++) t$2[r$2] = arguments[r$2 + 1];
								return h[o] = {
									callback: e$3,
									args: t$2
								}, i(o), o++;
							}, e$2.clearImmediate = f;
						}
						function f(e$3) {
							delete h[e$3];
						}
						function c(e$3) {
							if (u) setTimeout(c, 0, e$3);
							else {
								var t$2 = h[e$3];
								if (t$2) {
									u = !0;
									try {
										(function(e$4) {
											var t$3 = e$4.callback, r$2 = e$4.args;
											switch (r$2.length) {
												case 0:
													t$3();
													break;
												case 1:
													t$3(r$2[0]);
													break;
												case 2:
													t$3(r$2[0], r$2[1]);
													break;
												case 3:
													t$3(r$2[0], r$2[1], r$2[2]);
													break;
												default: t$3.apply(n, r$2);
											}
										})(t$2);
									} finally {
										f(e$3), u = !1;
									}
								}
							}
						}
						function d(e$3) {
							e$3.source === r$1 && "string" == typeof e$3.data && 0 === e$3.data.indexOf(a) && c(+e$3.data.slice(a.length));
						}
					})("undefined" == typeof self ? void 0 === e$1 ? this : e$1 : self);
				}).call(this, "undefined" != typeof global ? global : "undefined" != typeof self ? self : "undefined" != typeof window ? window : {});
			}, {}]
		}, {}, [10])(10);
	});
}) });

//#endregion
//#region ../../node_modules/.pnpm/docx-preview@0.3.7/node_modules/docx-preview/dist/docx-preview.mjs
var import_jszip_min = /* @__PURE__ */ __toESM(require_jszip_min(), 1);
var RelationshipTypes;
(function(RelationshipTypes$1) {
	RelationshipTypes$1["OfficeDocument"] = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument";
	RelationshipTypes$1["FontTable"] = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/fontTable";
	RelationshipTypes$1["Image"] = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/image";
	RelationshipTypes$1["Numbering"] = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering";
	RelationshipTypes$1["Styles"] = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles";
	RelationshipTypes$1["StylesWithEffects"] = "http://schemas.microsoft.com/office/2007/relationships/stylesWithEffects";
	RelationshipTypes$1["Theme"] = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme";
	RelationshipTypes$1["Settings"] = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings";
	RelationshipTypes$1["WebSettings"] = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/webSettings";
	RelationshipTypes$1["Hyperlink"] = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink";
	RelationshipTypes$1["Footnotes"] = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/footnotes";
	RelationshipTypes$1["Endnotes"] = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/endnotes";
	RelationshipTypes$1["Footer"] = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer";
	RelationshipTypes$1["Header"] = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/header";
	RelationshipTypes$1["ExtendedProperties"] = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties";
	RelationshipTypes$1["CoreProperties"] = "http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties";
	RelationshipTypes$1["CustomProperties"] = "http://schemas.openxmlformats.org/package/2006/relationships/metadata/custom-properties";
	RelationshipTypes$1["Comments"] = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments";
	RelationshipTypes$1["CommentsExtended"] = "http://schemas.microsoft.com/office/2011/relationships/commentsExtended";
	RelationshipTypes$1["AltChunk"] = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/aFChunk";
})(RelationshipTypes || (RelationshipTypes = {}));
function parseRelationships(root, xml) {
	return xml.elements(root).map((e) => ({
		id: xml.attr(e, "Id"),
		type: xml.attr(e, "Type"),
		target: xml.attr(e, "Target"),
		targetMode: xml.attr(e, "TargetMode")
	}));
}
function escapeClassName(className) {
	return className?.replace(/[ .]+/g, "-").replace(/[&]+/g, "and").toLowerCase();
}
function encloseFontFamily(fontFamily) {
	return /^[^"'].*\s.*[^"']$/.test(fontFamily) ? `'${fontFamily}'` : fontFamily;
}
function splitPath(path) {
	let si = path.lastIndexOf("/") + 1;
	return [si == 0 ? "" : path.substring(0, si), si == 0 ? path : path.substring(si)];
}
function resolvePath(path, base) {
	try {
		return new URL(path, "http://docx/" + base).toString().substring(12);
	} catch {
		return `${base}${path}`;
	}
}
function keyBy(array, by) {
	return array.reduce((a, x) => {
		a[by(x)] = x;
		return a;
	}, {});
}
function blobToBase64(blob) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onloadend = () => resolve(reader.result);
		reader.onerror = () => reject();
		reader.readAsDataURL(blob);
	});
}
function isObject(item) {
	return item && typeof item === "object" && !Array.isArray(item);
}
function isString(item) {
	return typeof item === "string" || item instanceof String;
}
function mergeDeep(target, ...sources) {
	if (!sources.length) return target;
	const source = sources.shift();
	if (isObject(target) && isObject(source)) for (const key in source) if (isObject(source[key])) mergeDeep(target[key] ?? (target[key] = {}), source[key]);
	else target[key] = source[key];
	return mergeDeep(target, ...sources);
}
function asArray(val) {
	return Array.isArray(val) ? val : [val];
}
function clamp(val, min, max) {
	return min > val ? min : max < val ? max : val;
}
const ns$1 = { wordml: "http://schemas.openxmlformats.org/wordprocessingml/2006/main" };
const LengthUsage = {
	Dxa: {
		mul: .05,
		unit: "pt"
	},
	Emu: {
		mul: 1 / 12700,
		unit: "pt"
	},
	FontSize: {
		mul: .5,
		unit: "pt"
	},
	Border: {
		mul: .125,
		unit: "pt",
		min: .25,
		max: 12
	},
	Point: {
		mul: 1,
		unit: "pt"
	},
	Percent: {
		mul: .02,
		unit: "%"
	}
};
function convertLength(val, usage = LengthUsage.Dxa) {
	if (val == null || /.+(p[xt]|[%])$/.test(val)) return val;
	var num = parseInt(val) * usage.mul;
	if (usage.min && usage.max) num = clamp(num, usage.min, usage.max);
	return `${num.toFixed(2)}${usage.unit}`;
}
function convertBoolean(v, defaultValue = false) {
	switch (v) {
		case "1": return true;
		case "0": return false;
		case "on": return true;
		case "off": return false;
		case "true": return true;
		case "false": return false;
		default: return defaultValue;
	}
}
function parseCommonProperty(elem, props, xml) {
	if (elem.namespaceURI != ns$1.wordml) return false;
	switch (elem.localName) {
		case "color":
			props.color = xml.attr(elem, "val");
			break;
		case "sz":
			props.fontSize = xml.lengthAttr(elem, "val", LengthUsage.FontSize);
			break;
		default: return false;
	}
	return true;
}
function parseXmlString(xmlString, trimXmlDeclaration = false) {
	if (trimXmlDeclaration) xmlString = xmlString.replace(/<[?].*[?]>/, "");
	xmlString = removeUTF8BOM(xmlString);
	const result = new DOMParser().parseFromString(xmlString, "application/xml");
	const errorText = hasXmlParserError(result);
	if (errorText) throw new Error(errorText);
	return result;
}
function hasXmlParserError(doc) {
	return doc.getElementsByTagName("parsererror")[0]?.textContent;
}
function removeUTF8BOM(data) {
	return data.charCodeAt(0) === 65279 ? data.substring(1) : data;
}
function serializeXmlString(elem) {
	return new XMLSerializer().serializeToString(elem);
}
var XmlParser = class {
	elements(elem, localName = null) {
		const result = [];
		for (let i = 0, l = elem.childNodes.length; i < l; i++) {
			let c = elem.childNodes.item(i);
			if (c.nodeType == Node.ELEMENT_NODE && (localName == null || c.localName == localName)) result.push(c);
		}
		return result;
	}
	element(elem, localName) {
		for (let i = 0, l = elem.childNodes.length; i < l; i++) {
			let c = elem.childNodes.item(i);
			if (c.nodeType == 1 && c.localName == localName) return c;
		}
		return null;
	}
	elementAttr(elem, localName, attrLocalName) {
		var el = this.element(elem, localName);
		return el ? this.attr(el, attrLocalName) : void 0;
	}
	attrs(elem) {
		return Array.from(elem.attributes);
	}
	attr(elem, localName) {
		for (let i = 0, l = elem.attributes.length; i < l; i++) {
			let a = elem.attributes.item(i);
			if (a.localName == localName) return a.value;
		}
		return null;
	}
	intAttr(node, attrName, defaultValue = null) {
		var val = this.attr(node, attrName);
		return val ? parseInt(val) : defaultValue;
	}
	hexAttr(node, attrName, defaultValue = null) {
		var val = this.attr(node, attrName);
		return val ? parseInt(val, 16) : defaultValue;
	}
	floatAttr(node, attrName, defaultValue = null) {
		var val = this.attr(node, attrName);
		return val ? parseFloat(val) : defaultValue;
	}
	boolAttr(node, attrName, defaultValue = null) {
		return convertBoolean(this.attr(node, attrName), defaultValue);
	}
	lengthAttr(node, attrName, usage = LengthUsage.Dxa) {
		return convertLength(this.attr(node, attrName), usage);
	}
};
const globalXmlParser = new XmlParser();
var Part = class {
	constructor(_package, path) {
		this._package = _package;
		this.path = path;
	}
	async load() {
		this.rels = await this._package.loadRelationships(this.path);
		const xmlText = await this._package.load(this.path);
		const xmlDoc = this._package.parseXmlDocument(xmlText);
		if (this._package.options.keepOrigin) this._xmlDocument = xmlDoc;
		this.parseXml(xmlDoc.firstElementChild);
	}
	save() {
		this._package.update(this.path, serializeXmlString(this._xmlDocument));
	}
	parseXml(root) {}
};
const embedFontTypeMap = {
	embedRegular: "regular",
	embedBold: "bold",
	embedItalic: "italic",
	embedBoldItalic: "boldItalic"
};
function parseFonts(root, xml) {
	return xml.elements(root).map((el) => parseFont(el, xml));
}
function parseFont(elem, xml) {
	let result = {
		name: xml.attr(elem, "name"),
		embedFontRefs: []
	};
	for (let el of xml.elements(elem)) switch (el.localName) {
		case "family":
			result.family = xml.attr(el, "val");
			break;
		case "altName":
			result.altName = xml.attr(el, "val");
			break;
		case "embedRegular":
		case "embedBold":
		case "embedItalic":
		case "embedBoldItalic":
			result.embedFontRefs.push(parseEmbedFontRef(el, xml));
			break;
	}
	return result;
}
function parseEmbedFontRef(elem, xml) {
	return {
		id: xml.attr(elem, "id"),
		key: xml.attr(elem, "fontKey"),
		type: embedFontTypeMap[elem.localName]
	};
}
var FontTablePart = class extends Part {
	parseXml(root) {
		this.fonts = parseFonts(root, this._package.xmlParser);
	}
};
var OpenXmlPackage = class OpenXmlPackage {
	constructor(_zip, options) {
		this._zip = _zip;
		this.options = options;
		this.xmlParser = new XmlParser();
	}
	get(path) {
		const p = normalizePath(path);
		return this._zip.files[p] ?? this._zip.files[p.replace(/\//g, "\\")];
	}
	update(path, content) {
		this._zip.file(path, content);
	}
	static async load(input, options) {
		return new OpenXmlPackage(await import_jszip_min.default.loadAsync(input), options);
	}
	save(type = "blob") {
		return this._zip.generateAsync({ type });
	}
	load(path, type = "string") {
		return this.get(path)?.async(type) ?? Promise.resolve(null);
	}
	async loadRelationships(path = null) {
		let relsPath = `_rels/.rels`;
		if (path != null) {
			const [f, fn] = splitPath(path);
			relsPath = `${f}_rels/${fn}.rels`;
		}
		const txt = await this.load(relsPath);
		return txt ? parseRelationships(this.parseXmlDocument(txt).firstElementChild, this.xmlParser) : null;
	}
	parseXmlDocument(txt) {
		return parseXmlString(txt, this.options.trimXmlDeclaration);
	}
};
function normalizePath(path) {
	return path.startsWith("/") ? path.substr(1) : path;
}
var DocumentPart = class extends Part {
	constructor(pkg, path, parser) {
		super(pkg, path);
		this._documentParser = parser;
	}
	parseXml(root) {
		this.body = this._documentParser.parseDocumentFile(root);
	}
};
function parseBorder(elem, xml) {
	return {
		type: xml.attr(elem, "val"),
		color: xml.attr(elem, "color"),
		size: xml.lengthAttr(elem, "sz", LengthUsage.Border),
		offset: xml.lengthAttr(elem, "space", LengthUsage.Point),
		frame: xml.boolAttr(elem, "frame"),
		shadow: xml.boolAttr(elem, "shadow")
	};
}
function parseBorders(elem, xml) {
	var result = {};
	for (let e of xml.elements(elem)) switch (e.localName) {
		case "left":
			result.left = parseBorder(e, xml);
			break;
		case "top":
			result.top = parseBorder(e, xml);
			break;
		case "right":
			result.right = parseBorder(e, xml);
			break;
		case "bottom":
			result.bottom = parseBorder(e, xml);
			break;
	}
	return result;
}
var SectionType;
(function(SectionType$1) {
	SectionType$1["Continuous"] = "continuous";
	SectionType$1["NextPage"] = "nextPage";
	SectionType$1["NextColumn"] = "nextColumn";
	SectionType$1["EvenPage"] = "evenPage";
	SectionType$1["OddPage"] = "oddPage";
})(SectionType || (SectionType = {}));
function parseSectionProperties(elem, xml = globalXmlParser) {
	var section = {};
	for (let e of xml.elements(elem)) switch (e.localName) {
		case "pgSz":
			section.pageSize = {
				width: xml.lengthAttr(e, "w"),
				height: xml.lengthAttr(e, "h"),
				orientation: xml.attr(e, "orient")
			};
			break;
		case "type":
			section.type = xml.attr(e, "val");
			break;
		case "pgMar":
			section.pageMargins = {
				left: xml.lengthAttr(e, "left"),
				right: xml.lengthAttr(e, "right"),
				top: xml.lengthAttr(e, "top"),
				bottom: xml.lengthAttr(e, "bottom"),
				header: xml.lengthAttr(e, "header"),
				footer: xml.lengthAttr(e, "footer"),
				gutter: xml.lengthAttr(e, "gutter")
			};
			break;
		case "cols":
			section.columns = parseColumns(e, xml);
			break;
		case "headerReference":
			(section.headerRefs ?? (section.headerRefs = [])).push(parseFooterHeaderReference(e, xml));
			break;
		case "footerReference":
			(section.footerRefs ?? (section.footerRefs = [])).push(parseFooterHeaderReference(e, xml));
			break;
		case "titlePg":
			section.titlePage = xml.boolAttr(e, "val", true);
			break;
		case "pgBorders":
			section.pageBorders = parseBorders(e, xml);
			break;
		case "pgNumType":
			section.pageNumber = parsePageNumber(e, xml);
			break;
	}
	return section;
}
function parseColumns(elem, xml) {
	return {
		numberOfColumns: xml.intAttr(elem, "num"),
		space: xml.lengthAttr(elem, "space"),
		separator: xml.boolAttr(elem, "sep"),
		equalWidth: xml.boolAttr(elem, "equalWidth", true),
		columns: xml.elements(elem, "col").map((e) => ({
			width: xml.lengthAttr(e, "w"),
			space: xml.lengthAttr(e, "space")
		}))
	};
}
function parsePageNumber(elem, xml) {
	return {
		chapSep: xml.attr(elem, "chapSep"),
		chapStyle: xml.attr(elem, "chapStyle"),
		format: xml.attr(elem, "fmt"),
		start: xml.intAttr(elem, "start")
	};
}
function parseFooterHeaderReference(elem, xml) {
	return {
		id: xml.attr(elem, "id"),
		type: xml.attr(elem, "type")
	};
}
function parseLineSpacing(elem, xml) {
	return {
		before: xml.lengthAttr(elem, "before"),
		after: xml.lengthAttr(elem, "after"),
		line: xml.intAttr(elem, "line"),
		lineRule: xml.attr(elem, "lineRule")
	};
}
function parseRunProperties(elem, xml) {
	let result = {};
	for (let el of xml.elements(elem)) parseRunProperty(el, result, xml);
	return result;
}
function parseRunProperty(elem, props, xml) {
	if (parseCommonProperty(elem, props, xml)) return true;
	return false;
}
function parseParagraphProperties(elem, xml) {
	let result = {};
	for (let el of xml.elements(elem)) parseParagraphProperty(el, result, xml);
	return result;
}
function parseParagraphProperty(elem, props, xml) {
	if (elem.namespaceURI != ns$1.wordml) return false;
	if (parseCommonProperty(elem, props, xml)) return true;
	switch (elem.localName) {
		case "tabs":
			props.tabs = parseTabs(elem, xml);
			break;
		case "sectPr":
			props.sectionProps = parseSectionProperties(elem, xml);
			break;
		case "numPr":
			props.numbering = parseNumbering$1(elem, xml);
			break;
		case "spacing":
			props.lineSpacing = parseLineSpacing(elem, xml);
			return false;
		case "textAlignment":
			props.textAlignment = xml.attr(elem, "val");
			return false;
		case "keepLines":
			props.keepLines = xml.boolAttr(elem, "val", true);
			break;
		case "keepNext":
			props.keepNext = xml.boolAttr(elem, "val", true);
			break;
		case "pageBreakBefore":
			props.pageBreakBefore = xml.boolAttr(elem, "val", true);
			break;
		case "outlineLvl":
			props.outlineLevel = xml.intAttr(elem, "val");
			break;
		case "pStyle":
			props.styleName = xml.attr(elem, "val");
			break;
		case "rPr":
			props.runProps = parseRunProperties(elem, xml);
			break;
		default: return false;
	}
	return true;
}
function parseTabs(elem, xml) {
	return xml.elements(elem, "tab").map((e) => ({
		position: xml.lengthAttr(e, "pos"),
		leader: xml.attr(e, "leader"),
		style: xml.attr(e, "val")
	}));
}
function parseNumbering$1(elem, xml) {
	var result = {};
	for (let e of xml.elements(elem)) switch (e.localName) {
		case "numId":
			result.id = xml.attr(e, "val");
			break;
		case "ilvl":
			result.level = xml.intAttr(e, "val");
			break;
	}
	return result;
}
function parseNumberingPart(elem, xml) {
	let result = {
		numberings: [],
		abstractNumberings: [],
		bulletPictures: []
	};
	for (let e of xml.elements(elem)) switch (e.localName) {
		case "num":
			result.numberings.push(parseNumbering(e, xml));
			break;
		case "abstractNum":
			result.abstractNumberings.push(parseAbstractNumbering(e, xml));
			break;
		case "numPicBullet":
			result.bulletPictures.push(parseNumberingBulletPicture(e, xml));
			break;
	}
	return result;
}
function parseNumbering(elem, xml) {
	let result = {
		id: xml.attr(elem, "numId"),
		overrides: []
	};
	for (let e of xml.elements(elem)) switch (e.localName) {
		case "abstractNumId":
			result.abstractId = xml.attr(e, "val");
			break;
		case "lvlOverride":
			result.overrides.push(parseNumberingLevelOverrride(e, xml));
			break;
	}
	return result;
}
function parseAbstractNumbering(elem, xml) {
	let result = {
		id: xml.attr(elem, "abstractNumId"),
		levels: []
	};
	for (let e of xml.elements(elem)) switch (e.localName) {
		case "name":
			result.name = xml.attr(e, "val");
			break;
		case "multiLevelType":
			result.multiLevelType = xml.attr(e, "val");
			break;
		case "numStyleLink":
			result.numberingStyleLink = xml.attr(e, "val");
			break;
		case "styleLink":
			result.styleLink = xml.attr(e, "val");
			break;
		case "lvl":
			result.levels.push(parseNumberingLevel(e, xml));
			break;
	}
	return result;
}
function parseNumberingLevel(elem, xml) {
	let result = { level: xml.intAttr(elem, "ilvl") };
	for (let e of xml.elements(elem)) switch (e.localName) {
		case "start":
			result.start = xml.attr(e, "val");
			break;
		case "lvlRestart":
			result.restart = xml.intAttr(e, "val");
			break;
		case "numFmt":
			result.format = xml.attr(e, "val");
			break;
		case "lvlText":
			result.text = xml.attr(e, "val");
			break;
		case "lvlJc":
			result.justification = xml.attr(e, "val");
			break;
		case "lvlPicBulletId":
			result.bulletPictureId = xml.attr(e, "val");
			break;
		case "pStyle":
			result.paragraphStyle = xml.attr(e, "val");
			break;
		case "pPr":
			result.paragraphProps = parseParagraphProperties(e, xml);
			break;
		case "rPr":
			result.runProps = parseRunProperties(e, xml);
			break;
	}
	return result;
}
function parseNumberingLevelOverrride(elem, xml) {
	let result = { level: xml.intAttr(elem, "ilvl") };
	for (let e of xml.elements(elem)) switch (e.localName) {
		case "startOverride":
			result.start = xml.intAttr(e, "val");
			break;
		case "lvl":
			result.numberingLevel = parseNumberingLevel(e, xml);
			break;
	}
	return result;
}
function parseNumberingBulletPicture(elem, xml) {
	var pict = xml.element(elem, "pict");
	var shape = pict && xml.element(pict, "shape");
	var imagedata = shape && xml.element(shape, "imagedata");
	return imagedata ? {
		id: xml.attr(elem, "numPicBulletId"),
		referenceId: xml.attr(imagedata, "id"),
		style: xml.attr(shape, "style")
	} : null;
}
var NumberingPart = class extends Part {
	constructor(pkg, path, parser) {
		super(pkg, path);
		this._documentParser = parser;
	}
	parseXml(root) {
		Object.assign(this, parseNumberingPart(root, this._package.xmlParser));
		this.domNumberings = this._documentParser.parseNumberingFile(root);
	}
};
var StylesPart = class extends Part {
	constructor(pkg, path, parser) {
		super(pkg, path);
		this._documentParser = parser;
	}
	parseXml(root) {
		this.styles = this._documentParser.parseStylesFile(root);
	}
};
var DomType;
(function(DomType$1) {
	DomType$1["Document"] = "document";
	DomType$1["Paragraph"] = "paragraph";
	DomType$1["Run"] = "run";
	DomType$1["Break"] = "break";
	DomType$1["NoBreakHyphen"] = "noBreakHyphen";
	DomType$1["Table"] = "table";
	DomType$1["Row"] = "row";
	DomType$1["Cell"] = "cell";
	DomType$1["Hyperlink"] = "hyperlink";
	DomType$1["SmartTag"] = "smartTag";
	DomType$1["Drawing"] = "drawing";
	DomType$1["Image"] = "image";
	DomType$1["Text"] = "text";
	DomType$1["Tab"] = "tab";
	DomType$1["Symbol"] = "symbol";
	DomType$1["BookmarkStart"] = "bookmarkStart";
	DomType$1["BookmarkEnd"] = "bookmarkEnd";
	DomType$1["Footer"] = "footer";
	DomType$1["Header"] = "header";
	DomType$1["FootnoteReference"] = "footnoteReference";
	DomType$1["EndnoteReference"] = "endnoteReference";
	DomType$1["Footnote"] = "footnote";
	DomType$1["Endnote"] = "endnote";
	DomType$1["SimpleField"] = "simpleField";
	DomType$1["ComplexField"] = "complexField";
	DomType$1["Instruction"] = "instruction";
	DomType$1["VmlPicture"] = "vmlPicture";
	DomType$1["MmlMath"] = "mmlMath";
	DomType$1["MmlMathParagraph"] = "mmlMathParagraph";
	DomType$1["MmlFraction"] = "mmlFraction";
	DomType$1["MmlFunction"] = "mmlFunction";
	DomType$1["MmlFunctionName"] = "mmlFunctionName";
	DomType$1["MmlNumerator"] = "mmlNumerator";
	DomType$1["MmlDenominator"] = "mmlDenominator";
	DomType$1["MmlRadical"] = "mmlRadical";
	DomType$1["MmlBase"] = "mmlBase";
	DomType$1["MmlDegree"] = "mmlDegree";
	DomType$1["MmlSuperscript"] = "mmlSuperscript";
	DomType$1["MmlSubscript"] = "mmlSubscript";
	DomType$1["MmlPreSubSuper"] = "mmlPreSubSuper";
	DomType$1["MmlSubArgument"] = "mmlSubArgument";
	DomType$1["MmlSuperArgument"] = "mmlSuperArgument";
	DomType$1["MmlNary"] = "mmlNary";
	DomType$1["MmlDelimiter"] = "mmlDelimiter";
	DomType$1["MmlRun"] = "mmlRun";
	DomType$1["MmlEquationArray"] = "mmlEquationArray";
	DomType$1["MmlLimit"] = "mmlLimit";
	DomType$1["MmlLimitLower"] = "mmlLimitLower";
	DomType$1["MmlMatrix"] = "mmlMatrix";
	DomType$1["MmlMatrixRow"] = "mmlMatrixRow";
	DomType$1["MmlBox"] = "mmlBox";
	DomType$1["MmlBar"] = "mmlBar";
	DomType$1["MmlGroupChar"] = "mmlGroupChar";
	DomType$1["VmlElement"] = "vmlElement";
	DomType$1["Inserted"] = "inserted";
	DomType$1["Deleted"] = "deleted";
	DomType$1["DeletedText"] = "deletedText";
	DomType$1["Comment"] = "comment";
	DomType$1["CommentReference"] = "commentReference";
	DomType$1["CommentRangeStart"] = "commentRangeStart";
	DomType$1["CommentRangeEnd"] = "commentRangeEnd";
	DomType$1["AltChunk"] = "altChunk";
})(DomType || (DomType = {}));
var OpenXmlElementBase = class {
	constructor() {
		this.children = [];
		this.cssStyle = {};
	}
};
var WmlHeader = class extends OpenXmlElementBase {
	constructor() {
		super(...arguments);
		this.type = DomType.Header;
	}
};
var WmlFooter = class extends OpenXmlElementBase {
	constructor() {
		super(...arguments);
		this.type = DomType.Footer;
	}
};
var BaseHeaderFooterPart = class extends Part {
	constructor(pkg, path, parser) {
		super(pkg, path);
		this._documentParser = parser;
	}
	parseXml(root) {
		this.rootElement = this.createRootElement();
		this.rootElement.children = this._documentParser.parseBodyElements(root);
	}
};
var HeaderPart = class extends BaseHeaderFooterPart {
	createRootElement() {
		return new WmlHeader();
	}
};
var FooterPart = class extends BaseHeaderFooterPart {
	createRootElement() {
		return new WmlFooter();
	}
};
function parseExtendedProps(root, xmlParser) {
	const result = {};
	for (let el of xmlParser.elements(root)) switch (el.localName) {
		case "Template":
			result.template = el.textContent;
			break;
		case "Pages":
			result.pages = safeParseToInt(el.textContent);
			break;
		case "Words":
			result.words = safeParseToInt(el.textContent);
			break;
		case "Characters":
			result.characters = safeParseToInt(el.textContent);
			break;
		case "Application":
			result.application = el.textContent;
			break;
		case "Lines":
			result.lines = safeParseToInt(el.textContent);
			break;
		case "Paragraphs":
			result.paragraphs = safeParseToInt(el.textContent);
			break;
		case "Company":
			result.company = el.textContent;
			break;
		case "AppVersion":
			result.appVersion = el.textContent;
			break;
	}
	return result;
}
function safeParseToInt(value) {
	if (typeof value === "undefined") return;
	return parseInt(value);
}
var ExtendedPropsPart = class extends Part {
	parseXml(root) {
		this.props = parseExtendedProps(root, this._package.xmlParser);
	}
};
function parseCoreProps(root, xmlParser) {
	const result = {};
	for (let el of xmlParser.elements(root)) switch (el.localName) {
		case "title":
			result.title = el.textContent;
			break;
		case "description":
			result.description = el.textContent;
			break;
		case "subject":
			result.subject = el.textContent;
			break;
		case "creator":
			result.creator = el.textContent;
			break;
		case "keywords":
			result.keywords = el.textContent;
			break;
		case "language":
			result.language = el.textContent;
			break;
		case "lastModifiedBy":
			result.lastModifiedBy = el.textContent;
			break;
		case "revision":
			el.textContent && (result.revision = parseInt(el.textContent));
			break;
	}
	return result;
}
var CorePropsPart = class extends Part {
	parseXml(root) {
		this.props = parseCoreProps(root, this._package.xmlParser);
	}
};
var DmlTheme = class {};
function parseTheme(elem, xml) {
	var result = new DmlTheme();
	var themeElements = xml.element(elem, "themeElements");
	for (let el of xml.elements(themeElements)) switch (el.localName) {
		case "clrScheme":
			result.colorScheme = parseColorScheme(el, xml);
			break;
		case "fontScheme":
			result.fontScheme = parseFontScheme(el, xml);
			break;
	}
	return result;
}
function parseColorScheme(elem, xml) {
	var result = {
		name: xml.attr(elem, "name"),
		colors: {}
	};
	for (let el of xml.elements(elem)) {
		var srgbClr = xml.element(el, "srgbClr");
		var sysClr = xml.element(el, "sysClr");
		if (srgbClr) result.colors[el.localName] = xml.attr(srgbClr, "val");
		else if (sysClr) result.colors[el.localName] = xml.attr(sysClr, "lastClr");
	}
	return result;
}
function parseFontScheme(elem, xml) {
	var result = { name: xml.attr(elem, "name") };
	for (let el of xml.elements(elem)) switch (el.localName) {
		case "majorFont":
			result.majorFont = parseFontInfo(el, xml);
			break;
		case "minorFont":
			result.minorFont = parseFontInfo(el, xml);
			break;
	}
	return result;
}
function parseFontInfo(elem, xml) {
	return {
		latinTypeface: xml.elementAttr(elem, "latin", "typeface"),
		eaTypeface: xml.elementAttr(elem, "ea", "typeface"),
		csTypeface: xml.elementAttr(elem, "cs", "typeface")
	};
}
var ThemePart = class extends Part {
	constructor(pkg, path) {
		super(pkg, path);
	}
	parseXml(root) {
		this.theme = parseTheme(root, this._package.xmlParser);
	}
};
var WmlBaseNote = class {};
var WmlFootnote = class extends WmlBaseNote {
	constructor() {
		super(...arguments);
		this.type = DomType.Footnote;
	}
};
var WmlEndnote = class extends WmlBaseNote {
	constructor() {
		super(...arguments);
		this.type = DomType.Endnote;
	}
};
var BaseNotePart = class extends Part {
	constructor(pkg, path, parser) {
		super(pkg, path);
		this._documentParser = parser;
	}
};
var FootnotesPart = class extends BaseNotePart {
	constructor(pkg, path, parser) {
		super(pkg, path, parser);
	}
	parseXml(root) {
		this.notes = this._documentParser.parseNotes(root, "footnote", WmlFootnote);
	}
};
var EndnotesPart = class extends BaseNotePart {
	constructor(pkg, path, parser) {
		super(pkg, path, parser);
	}
	parseXml(root) {
		this.notes = this._documentParser.parseNotes(root, "endnote", WmlEndnote);
	}
};
function parseSettings(elem, xml) {
	var result = {};
	for (let el of xml.elements(elem)) switch (el.localName) {
		case "defaultTabStop":
			result.defaultTabStop = xml.lengthAttr(el, "val");
			break;
		case "footnotePr":
			result.footnoteProps = parseNoteProperties(el, xml);
			break;
		case "endnotePr":
			result.endnoteProps = parseNoteProperties(el, xml);
			break;
		case "autoHyphenation":
			result.autoHyphenation = xml.boolAttr(el, "val");
			break;
	}
	return result;
}
function parseNoteProperties(elem, xml) {
	var result = { defaultNoteIds: [] };
	for (let el of xml.elements(elem)) switch (el.localName) {
		case "numFmt":
			result.nummeringFormat = xml.attr(el, "val");
			break;
		case "footnote":
		case "endnote":
			result.defaultNoteIds.push(xml.attr(el, "id"));
			break;
	}
	return result;
}
var SettingsPart = class extends Part {
	constructor(pkg, path) {
		super(pkg, path);
	}
	parseXml(root) {
		this.settings = parseSettings(root, this._package.xmlParser);
	}
};
function parseCustomProps(root, xml) {
	return xml.elements(root, "property").map((e) => {
		const firstChild = e.firstChild;
		return {
			formatId: xml.attr(e, "fmtid"),
			name: xml.attr(e, "name"),
			type: firstChild.nodeName,
			value: firstChild.textContent
		};
	});
}
var CustomPropsPart = class extends Part {
	parseXml(root) {
		this.props = parseCustomProps(root, this._package.xmlParser);
	}
};
var CommentsPart = class extends Part {
	constructor(pkg, path, parser) {
		super(pkg, path);
		this._documentParser = parser;
	}
	parseXml(root) {
		this.comments = this._documentParser.parseComments(root);
		this.commentMap = keyBy(this.comments, (x) => x.id);
	}
};
var CommentsExtendedPart = class extends Part {
	constructor(pkg, path) {
		super(pkg, path);
		this.comments = [];
	}
	parseXml(root) {
		const xml = this._package.xmlParser;
		for (let el of xml.elements(root, "commentEx")) this.comments.push({
			paraId: xml.attr(el, "paraId"),
			paraIdParent: xml.attr(el, "paraIdParent"),
			done: xml.boolAttr(el, "done")
		});
		this.commentMap = keyBy(this.comments, (x) => x.paraId);
	}
};
const topLevelRels = [
	{
		type: RelationshipTypes.OfficeDocument,
		target: "word/document.xml"
	},
	{
		type: RelationshipTypes.ExtendedProperties,
		target: "docProps/app.xml"
	},
	{
		type: RelationshipTypes.CoreProperties,
		target: "docProps/core.xml"
	},
	{
		type: RelationshipTypes.CustomProperties,
		target: "docProps/custom.xml"
	}
];
var WordDocument = class WordDocument {
	constructor() {
		this.parts = [];
		this.partsMap = {};
	}
	static async load(blob, parser, options) {
		var d = new WordDocument();
		d._options = options;
		d._parser = parser;
		d._package = await OpenXmlPackage.load(blob, options);
		d.rels = await d._package.loadRelationships();
		await Promise.all(topLevelRels.map((rel) => {
			const r = d.rels.find((x) => x.type === rel.type) ?? rel;
			return d.loadRelationshipPart(r.target, r.type);
		}));
		return d;
	}
	save(type = "blob") {
		return this._package.save(type);
	}
	async loadRelationshipPart(path, type) {
		if (this.partsMap[path]) return this.partsMap[path];
		if (!this._package.get(path)) return null;
		let part = null;
		switch (type) {
			case RelationshipTypes.OfficeDocument:
				this.documentPart = part = new DocumentPart(this._package, path, this._parser);
				break;
			case RelationshipTypes.FontTable:
				this.fontTablePart = part = new FontTablePart(this._package, path);
				break;
			case RelationshipTypes.Numbering:
				this.numberingPart = part = new NumberingPart(this._package, path, this._parser);
				break;
			case RelationshipTypes.Styles:
				this.stylesPart = part = new StylesPart(this._package, path, this._parser);
				break;
			case RelationshipTypes.Theme:
				this.themePart = part = new ThemePart(this._package, path);
				break;
			case RelationshipTypes.Footnotes:
				this.footnotesPart = part = new FootnotesPart(this._package, path, this._parser);
				break;
			case RelationshipTypes.Endnotes:
				this.endnotesPart = part = new EndnotesPart(this._package, path, this._parser);
				break;
			case RelationshipTypes.Footer:
				part = new FooterPart(this._package, path, this._parser);
				break;
			case RelationshipTypes.Header:
				part = new HeaderPart(this._package, path, this._parser);
				break;
			case RelationshipTypes.CoreProperties:
				this.corePropsPart = part = new CorePropsPart(this._package, path);
				break;
			case RelationshipTypes.ExtendedProperties:
				this.extendedPropsPart = part = new ExtendedPropsPart(this._package, path);
				break;
			case RelationshipTypes.CustomProperties:
				part = new CustomPropsPart(this._package, path);
				break;
			case RelationshipTypes.Settings:
				this.settingsPart = part = new SettingsPart(this._package, path);
				break;
			case RelationshipTypes.Comments:
				this.commentsPart = part = new CommentsPart(this._package, path, this._parser);
				break;
			case RelationshipTypes.CommentsExtended:
				this.commentsExtendedPart = part = new CommentsExtendedPart(this._package, path);
				break;
		}
		if (part == null) return Promise.resolve(null);
		this.partsMap[path] = part;
		this.parts.push(part);
		await part.load();
		if (part.rels?.length > 0) {
			const [folder] = splitPath(part.path);
			await Promise.all(part.rels.map((rel) => this.loadRelationshipPart(resolvePath(rel.target, folder), rel.type)));
		}
		return part;
	}
	async loadDocumentImage(id, part) {
		const x = await this.loadResource(part ?? this.documentPart, id, "blob");
		return this.blobToURL(x);
	}
	async loadNumberingImage(id) {
		const x = await this.loadResource(this.numberingPart, id, "blob");
		return this.blobToURL(x);
	}
	async loadFont(id, key) {
		const x = await this.loadResource(this.fontTablePart, id, "uint8array");
		return x ? this.blobToURL(new Blob([deobfuscate(x, key)])) : x;
	}
	async loadAltChunk(id, part) {
		return await this.loadResource(part ?? this.documentPart, id, "string");
	}
	blobToURL(blob) {
		if (!blob) return null;
		if (this._options.useBase64URL) return blobToBase64(blob);
		return URL.createObjectURL(blob);
	}
	findPartByRelId(id, basePart = null) {
		var rel = (basePart.rels ?? this.rels).find((r) => r.id == id);
		const folder = basePart ? splitPath(basePart.path)[0] : "";
		return rel ? this.partsMap[resolvePath(rel.target, folder)] : null;
	}
	getPathById(part, id) {
		const rel = part.rels.find((x) => x.id == id);
		const [folder] = splitPath(part.path);
		return rel ? resolvePath(rel.target, folder) : null;
	}
	loadResource(part, id, outputType) {
		const path = this.getPathById(part, id);
		return path ? this._package.load(path, outputType) : Promise.resolve(null);
	}
};
function deobfuscate(data, guidKey) {
	const len = 16;
	const trimmed = guidKey.replace(/{|}|-/g, "");
	const numbers = new Array(len);
	for (let i = 0; i < len; i++) numbers[len - i - 1] = parseInt(trimmed.substring(i * 2, i * 2 + 2), 16);
	for (let i = 0; i < 32; i++) data[i] = data[i] ^ numbers[i % len];
	return data;
}
function parseBookmarkStart(elem, xml) {
	return {
		type: DomType.BookmarkStart,
		id: xml.attr(elem, "id"),
		name: xml.attr(elem, "name"),
		colFirst: xml.intAttr(elem, "colFirst"),
		colLast: xml.intAttr(elem, "colLast")
	};
}
function parseBookmarkEnd(elem, xml) {
	return {
		type: DomType.BookmarkEnd,
		id: xml.attr(elem, "id")
	};
}
var VmlElement = class extends OpenXmlElementBase {
	constructor() {
		super(...arguments);
		this.type = DomType.VmlElement;
		this.attrs = {};
	}
};
function parseVmlElement(elem, parser) {
	var result = new VmlElement();
	switch (elem.localName) {
		case "rect":
			result.tagName = "rect";
			Object.assign(result.attrs, {
				width: "100%",
				height: "100%"
			});
			break;
		case "oval":
			result.tagName = "ellipse";
			Object.assign(result.attrs, {
				cx: "50%",
				cy: "50%",
				rx: "50%",
				ry: "50%"
			});
			break;
		case "line":
			result.tagName = "line";
			break;
		case "shape":
			result.tagName = "g";
			break;
		case "textbox":
			result.tagName = "foreignObject";
			Object.assign(result.attrs, {
				width: "100%",
				height: "100%"
			});
			break;
		default: return null;
	}
	for (const at of globalXmlParser.attrs(elem)) switch (at.localName) {
		case "style":
			result.cssStyleText = at.value;
			break;
		case "fillcolor":
			result.attrs.fill = at.value;
			break;
		case "from":
			const [x1, y1] = parsePoint(at.value);
			Object.assign(result.attrs, {
				x1,
				y1
			});
			break;
		case "to":
			const [x2, y2] = parsePoint(at.value);
			Object.assign(result.attrs, {
				x2,
				y2
			});
			break;
	}
	for (const el of globalXmlParser.elements(elem)) switch (el.localName) {
		case "stroke":
			Object.assign(result.attrs, parseStroke(el));
			break;
		case "fill":
			Object.assign(result.attrs, parseFill());
			break;
		case "imagedata":
			result.tagName = "image";
			Object.assign(result.attrs, {
				width: "100%",
				height: "100%"
			});
			result.imageHref = {
				id: globalXmlParser.attr(el, "id"),
				title: globalXmlParser.attr(el, "title")
			};
			break;
		case "txbxContent":
			result.children.push(...parser.parseBodyElements(el));
			break;
		default:
			const child = parseVmlElement(el, parser);
			child && result.children.push(child);
			break;
	}
	return result;
}
function parseStroke(el) {
	return {
		"stroke": globalXmlParser.attr(el, "color"),
		"stroke-width": globalXmlParser.lengthAttr(el, "weight", LengthUsage.Emu) ?? "1px"
	};
}
function parseFill(el) {
	return {};
}
function parsePoint(val) {
	return val.split(",");
}
var WmlComment = class extends OpenXmlElementBase {
	constructor() {
		super(...arguments);
		this.type = DomType.Comment;
	}
};
var WmlCommentReference = class extends OpenXmlElementBase {
	constructor(id) {
		super();
		this.id = id;
		this.type = DomType.CommentReference;
	}
};
var WmlCommentRangeStart = class extends OpenXmlElementBase {
	constructor(id) {
		super();
		this.id = id;
		this.type = DomType.CommentRangeStart;
	}
};
var WmlCommentRangeEnd = class extends OpenXmlElementBase {
	constructor(id) {
		super();
		this.id = id;
		this.type = DomType.CommentRangeEnd;
	}
};
var autos = {
	shd: "inherit",
	color: "black",
	borderColor: "black",
	highlight: "transparent"
};
const supportedNamespaceURIs = [];
const mmlTagMap = {
	"oMath": DomType.MmlMath,
	"oMathPara": DomType.MmlMathParagraph,
	"f": DomType.MmlFraction,
	"func": DomType.MmlFunction,
	"fName": DomType.MmlFunctionName,
	"num": DomType.MmlNumerator,
	"den": DomType.MmlDenominator,
	"rad": DomType.MmlRadical,
	"deg": DomType.MmlDegree,
	"e": DomType.MmlBase,
	"sSup": DomType.MmlSuperscript,
	"sSub": DomType.MmlSubscript,
	"sPre": DomType.MmlPreSubSuper,
	"sup": DomType.MmlSuperArgument,
	"sub": DomType.MmlSubArgument,
	"d": DomType.MmlDelimiter,
	"nary": DomType.MmlNary,
	"eqArr": DomType.MmlEquationArray,
	"lim": DomType.MmlLimit,
	"limLow": DomType.MmlLimitLower,
	"m": DomType.MmlMatrix,
	"mr": DomType.MmlMatrixRow,
	"box": DomType.MmlBox,
	"bar": DomType.MmlBar,
	"groupChr": DomType.MmlGroupChar
};
var DocumentParser = class {
	constructor(options) {
		this.options = {
			ignoreWidth: false,
			debug: false,
			...options
		};
	}
	parseNotes(xmlDoc, elemName, elemClass) {
		var result = [];
		for (let el of globalXmlParser.elements(xmlDoc, elemName)) {
			const node = new elemClass();
			node.id = globalXmlParser.attr(el, "id");
			node.noteType = globalXmlParser.attr(el, "type");
			node.children = this.parseBodyElements(el);
			result.push(node);
		}
		return result;
	}
	parseComments(xmlDoc) {
		var result = [];
		for (let el of globalXmlParser.elements(xmlDoc, "comment")) {
			const item = new WmlComment();
			item.id = globalXmlParser.attr(el, "id");
			item.author = globalXmlParser.attr(el, "author");
			item.initials = globalXmlParser.attr(el, "initials");
			item.date = globalXmlParser.attr(el, "date");
			item.children = this.parseBodyElements(el);
			result.push(item);
		}
		return result;
	}
	parseDocumentFile(xmlDoc) {
		var xbody = globalXmlParser.element(xmlDoc, "body");
		var background = globalXmlParser.element(xmlDoc, "background");
		var sectPr = globalXmlParser.element(xbody, "sectPr");
		return {
			type: DomType.Document,
			children: this.parseBodyElements(xbody),
			props: sectPr ? parseSectionProperties(sectPr, globalXmlParser) : {},
			cssStyle: background ? this.parseBackground(background) : {}
		};
	}
	parseBackground(elem) {
		var result = {};
		var color = xmlUtil.colorAttr(elem, "color");
		if (color) result["background-color"] = color;
		return result;
	}
	parseBodyElements(element) {
		var children = [];
		for (const elem of globalXmlParser.elements(element)) switch (elem.localName) {
			case "p":
				children.push(this.parseParagraph(elem));
				break;
			case "altChunk":
				children.push(this.parseAltChunk(elem));
				break;
			case "tbl":
				children.push(this.parseTable(elem));
				break;
			case "sdt":
				children.push(...this.parseSdt(elem, (e) => this.parseBodyElements(e)));
				break;
		}
		return children;
	}
	parseStylesFile(xstyles) {
		var result = [];
		for (const n of globalXmlParser.elements(xstyles)) switch (n.localName) {
			case "style":
				result.push(this.parseStyle(n));
				break;
			case "docDefaults":
				result.push(this.parseDefaultStyles(n));
				break;
		}
		return result;
	}
	parseDefaultStyles(node) {
		var result = {
			id: null,
			name: null,
			target: null,
			basedOn: null,
			styles: []
		};
		for (const c of globalXmlParser.elements(node)) switch (c.localName) {
			case "rPrDefault":
				var rPr = globalXmlParser.element(c, "rPr");
				if (rPr) result.styles.push({
					target: "span",
					values: this.parseDefaultProperties(rPr, {})
				});
				break;
			case "pPrDefault":
				var pPr = globalXmlParser.element(c, "pPr");
				if (pPr) result.styles.push({
					target: "p",
					values: this.parseDefaultProperties(pPr, {})
				});
				break;
		}
		return result;
	}
	parseStyle(node) {
		var result = {
			id: globalXmlParser.attr(node, "styleId"),
			isDefault: globalXmlParser.boolAttr(node, "default"),
			name: null,
			target: null,
			basedOn: null,
			styles: [],
			linked: null
		};
		switch (globalXmlParser.attr(node, "type")) {
			case "paragraph":
				result.target = "p";
				break;
			case "table":
				result.target = "table";
				break;
			case "character":
				result.target = "span";
				break;
		}
		for (const n of globalXmlParser.elements(node)) switch (n.localName) {
			case "basedOn":
				result.basedOn = globalXmlParser.attr(n, "val");
				break;
			case "name":
				result.name = globalXmlParser.attr(n, "val");
				break;
			case "link":
				result.linked = globalXmlParser.attr(n, "val");
				break;
			case "next":
				result.next = globalXmlParser.attr(n, "val");
				break;
			case "aliases":
				result.aliases = globalXmlParser.attr(n, "val").split(",");
				break;
			case "pPr":
				result.styles.push({
					target: "p",
					values: this.parseDefaultProperties(n, {})
				});
				result.paragraphProps = parseParagraphProperties(n, globalXmlParser);
				break;
			case "rPr":
				result.styles.push({
					target: "span",
					values: this.parseDefaultProperties(n, {})
				});
				result.runProps = parseRunProperties(n, globalXmlParser);
				break;
			case "tblPr":
			case "tcPr":
				result.styles.push({
					target: "td",
					values: this.parseDefaultProperties(n, {})
				});
				break;
			case "tblStylePr":
				for (let s of this.parseTableStyle(n)) result.styles.push(s);
				break;
			case "rsid":
			case "qFormat":
			case "hidden":
			case "semiHidden":
			case "unhideWhenUsed":
			case "autoRedefine":
			case "uiPriority": break;
			default: this.options.debug && console.warn(`DOCX: Unknown style element: ${n.localName}`);
		}
		return result;
	}
	parseTableStyle(node) {
		var result = [];
		var type = globalXmlParser.attr(node, "type");
		var selector = "";
		var modificator = "";
		switch (type) {
			case "firstRow":
				modificator = ".first-row";
				selector = "tr.first-row td";
				break;
			case "lastRow":
				modificator = ".last-row";
				selector = "tr.last-row td";
				break;
			case "firstCol":
				modificator = ".first-col";
				selector = "td.first-col";
				break;
			case "lastCol":
				modificator = ".last-col";
				selector = "td.last-col";
				break;
			case "band1Vert":
				modificator = ":not(.no-vband)";
				selector = "td.odd-col";
				break;
			case "band2Vert":
				modificator = ":not(.no-vband)";
				selector = "td.even-col";
				break;
			case "band1Horz":
				modificator = ":not(.no-hband)";
				selector = "tr.odd-row";
				break;
			case "band2Horz":
				modificator = ":not(.no-hband)";
				selector = "tr.even-row";
				break;
			default: return [];
		}
		for (const n of globalXmlParser.elements(node)) switch (n.localName) {
			case "pPr":
				result.push({
					target: `${selector} p`,
					mod: modificator,
					values: this.parseDefaultProperties(n, {})
				});
				break;
			case "rPr":
				result.push({
					target: `${selector} span`,
					mod: modificator,
					values: this.parseDefaultProperties(n, {})
				});
				break;
			case "tblPr":
			case "tcPr":
				result.push({
					target: selector,
					mod: modificator,
					values: this.parseDefaultProperties(n, {})
				});
				break;
		}
		return result;
	}
	parseNumberingFile(node) {
		var result = [];
		var mapping = {};
		var bullets = [];
		for (const n of globalXmlParser.elements(node)) switch (n.localName) {
			case "abstractNum":
				this.parseAbstractNumbering(n, bullets).forEach((x) => result.push(x));
				break;
			case "numPicBullet":
				bullets.push(this.parseNumberingPicBullet(n));
				break;
			case "num":
				var numId = globalXmlParser.attr(n, "numId");
				var abstractNumId = globalXmlParser.elementAttr(n, "abstractNumId", "val");
				mapping[abstractNumId] = numId;
				break;
		}
		result.forEach((x) => x.id = mapping[x.id]);
		return result;
	}
	parseNumberingPicBullet(elem) {
		var pict = globalXmlParser.element(elem, "pict");
		var shape = pict && globalXmlParser.element(pict, "shape");
		var imagedata = shape && globalXmlParser.element(shape, "imagedata");
		return imagedata ? {
			id: globalXmlParser.intAttr(elem, "numPicBulletId"),
			src: globalXmlParser.attr(imagedata, "id"),
			style: globalXmlParser.attr(shape, "style")
		} : null;
	}
	parseAbstractNumbering(node, bullets) {
		var result = [];
		var id = globalXmlParser.attr(node, "abstractNumId");
		for (const n of globalXmlParser.elements(node)) switch (n.localName) {
			case "lvl":
				result.push(this.parseNumberingLevel(id, n, bullets));
				break;
		}
		return result;
	}
	parseNumberingLevel(id, node, bullets) {
		var result = {
			id,
			level: globalXmlParser.intAttr(node, "ilvl"),
			start: 1,
			pStyleName: void 0,
			pStyle: {},
			rStyle: {},
			suff: "tab"
		};
		for (const n of globalXmlParser.elements(node)) switch (n.localName) {
			case "start":
				result.start = globalXmlParser.intAttr(n, "val");
				break;
			case "pPr":
				this.parseDefaultProperties(n, result.pStyle);
				break;
			case "rPr":
				this.parseDefaultProperties(n, result.rStyle);
				break;
			case "lvlPicBulletId":
				var bulletId = globalXmlParser.intAttr(n, "val");
				result.bullet = bullets.find((x) => x?.id == bulletId);
				break;
			case "lvlText":
				result.levelText = globalXmlParser.attr(n, "val");
				break;
			case "pStyle":
				result.pStyleName = globalXmlParser.attr(n, "val");
				break;
			case "numFmt":
				result.format = globalXmlParser.attr(n, "val");
				break;
			case "suff":
				result.suff = globalXmlParser.attr(n, "val");
				break;
		}
		return result;
	}
	parseSdt(node, parser) {
		const sdtContent = globalXmlParser.element(node, "sdtContent");
		return sdtContent ? parser(sdtContent) : [];
	}
	parseInserted(node, parentParser) {
		return {
			type: DomType.Inserted,
			children: parentParser(node)?.children ?? []
		};
	}
	parseDeleted(node, parentParser) {
		return {
			type: DomType.Deleted,
			children: parentParser(node)?.children ?? []
		};
	}
	parseAltChunk(node) {
		return {
			type: DomType.AltChunk,
			children: [],
			id: globalXmlParser.attr(node, "id")
		};
	}
	parseParagraph(node) {
		var result = {
			type: DomType.Paragraph,
			children: []
		};
		for (let el of globalXmlParser.elements(node)) switch (el.localName) {
			case "pPr":
				this.parseParagraphProperties(el, result);
				break;
			case "r":
				result.children.push(this.parseRun(el, result));
				break;
			case "hyperlink":
				result.children.push(this.parseHyperlink(el, result));
				break;
			case "smartTag":
				result.children.push(this.parseSmartTag(el, result));
				break;
			case "bookmarkStart":
				result.children.push(parseBookmarkStart(el, globalXmlParser));
				break;
			case "bookmarkEnd":
				result.children.push(parseBookmarkEnd(el, globalXmlParser));
				break;
			case "commentRangeStart":
				result.children.push(new WmlCommentRangeStart(globalXmlParser.attr(el, "id")));
				break;
			case "commentRangeEnd":
				result.children.push(new WmlCommentRangeEnd(globalXmlParser.attr(el, "id")));
				break;
			case "oMath":
			case "oMathPara":
				result.children.push(this.parseMathElement(el));
				break;
			case "sdt":
				result.children.push(...this.parseSdt(el, (e) => this.parseParagraph(e).children));
				break;
			case "ins":
				result.children.push(this.parseInserted(el, (e) => this.parseParagraph(e)));
				break;
			case "del":
				result.children.push(this.parseDeleted(el, (e) => this.parseParagraph(e)));
				break;
		}
		return result;
	}
	parseParagraphProperties(elem, paragraph) {
		this.parseDefaultProperties(elem, paragraph.cssStyle = {}, null, (c) => {
			if (parseParagraphProperty(c, paragraph, globalXmlParser)) return true;
			switch (c.localName) {
				case "pStyle":
					paragraph.styleName = globalXmlParser.attr(c, "val");
					break;
				case "cnfStyle":
					paragraph.className = values.classNameOfCnfStyle(c);
					break;
				case "framePr":
					this.parseFrame(c, paragraph);
					break;
				case "rPr": break;
				default: return false;
			}
			return true;
		});
	}
	parseFrame(node, paragraph) {
		if (globalXmlParser.attr(node, "dropCap") == "drop") paragraph.cssStyle["float"] = "left";
	}
	parseHyperlink(node, parent) {
		var result = {
			type: DomType.Hyperlink,
			parent,
			children: []
		};
		result.anchor = globalXmlParser.attr(node, "anchor");
		result.id = globalXmlParser.attr(node, "id");
		for (const c of globalXmlParser.elements(node)) switch (c.localName) {
			case "r":
				result.children.push(this.parseRun(c, result));
				break;
		}
		return result;
	}
	parseSmartTag(node, parent) {
		var result = {
			type: DomType.SmartTag,
			parent,
			children: []
		};
		var uri = globalXmlParser.attr(node, "uri");
		var element = globalXmlParser.attr(node, "element");
		if (uri) result.uri = uri;
		if (element) result.element = element;
		for (const c of globalXmlParser.elements(node)) switch (c.localName) {
			case "r":
				result.children.push(this.parseRun(c, result));
				break;
		}
		return result;
	}
	parseRun(node, parent) {
		var result = {
			type: DomType.Run,
			parent,
			children: []
		};
		for (let c of globalXmlParser.elements(node)) {
			c = this.checkAlternateContent(c);
			switch (c.localName) {
				case "t":
					result.children.push({
						type: DomType.Text,
						text: c.textContent
					});
					break;
				case "delText":
					result.children.push({
						type: DomType.DeletedText,
						text: c.textContent
					});
					break;
				case "commentReference":
					result.children.push(new WmlCommentReference(globalXmlParser.attr(c, "id")));
					break;
				case "fldSimple":
					result.children.push({
						type: DomType.SimpleField,
						instruction: globalXmlParser.attr(c, "instr"),
						lock: globalXmlParser.boolAttr(c, "lock", false),
						dirty: globalXmlParser.boolAttr(c, "dirty", false)
					});
					break;
				case "instrText":
					result.fieldRun = true;
					result.children.push({
						type: DomType.Instruction,
						text: c.textContent
					});
					break;
				case "fldChar":
					result.fieldRun = true;
					result.children.push({
						type: DomType.ComplexField,
						charType: globalXmlParser.attr(c, "fldCharType"),
						lock: globalXmlParser.boolAttr(c, "lock", false),
						dirty: globalXmlParser.boolAttr(c, "dirty", false)
					});
					break;
				case "noBreakHyphen":
					result.children.push({ type: DomType.NoBreakHyphen });
					break;
				case "br":
					result.children.push({
						type: DomType.Break,
						break: globalXmlParser.attr(c, "type") || "textWrapping"
					});
					break;
				case "lastRenderedPageBreak":
					result.children.push({
						type: DomType.Break,
						break: "lastRenderedPageBreak"
					});
					break;
				case "sym":
					result.children.push({
						type: DomType.Symbol,
						font: encloseFontFamily(globalXmlParser.attr(c, "font")),
						char: globalXmlParser.attr(c, "char")
					});
					break;
				case "tab":
					result.children.push({ type: DomType.Tab });
					break;
				case "footnoteReference":
					result.children.push({
						type: DomType.FootnoteReference,
						id: globalXmlParser.attr(c, "id")
					});
					break;
				case "endnoteReference":
					result.children.push({
						type: DomType.EndnoteReference,
						id: globalXmlParser.attr(c, "id")
					});
					break;
				case "drawing":
					let d = this.parseDrawing(c);
					if (d) result.children = [d];
					break;
				case "pict":
					result.children.push(this.parseVmlPicture(c));
					break;
				case "rPr":
					this.parseRunProperties(c, result);
					break;
			}
		}
		return result;
	}
	parseMathElement(elem) {
		const propsTag = `${elem.localName}Pr`;
		const result = {
			type: mmlTagMap[elem.localName],
			children: []
		};
		for (const el of globalXmlParser.elements(elem)) if (mmlTagMap[el.localName]) result.children.push(this.parseMathElement(el));
		else if (el.localName == "r") {
			var run = this.parseRun(el);
			run.type = DomType.MmlRun;
			result.children.push(run);
		} else if (el.localName == propsTag) result.props = this.parseMathProperies(el);
		return result;
	}
	parseMathProperies(elem) {
		const result = {};
		for (const el of globalXmlParser.elements(elem)) switch (el.localName) {
			case "chr":
				result.char = globalXmlParser.attr(el, "val");
				break;
			case "vertJc":
				result.verticalJustification = globalXmlParser.attr(el, "val");
				break;
			case "pos":
				result.position = globalXmlParser.attr(el, "val");
				break;
			case "degHide":
				result.hideDegree = globalXmlParser.boolAttr(el, "val");
				break;
			case "begChr":
				result.beginChar = globalXmlParser.attr(el, "val");
				break;
			case "endChr":
				result.endChar = globalXmlParser.attr(el, "val");
				break;
		}
		return result;
	}
	parseRunProperties(elem, run) {
		this.parseDefaultProperties(elem, run.cssStyle = {}, null, (c) => {
			switch (c.localName) {
				case "rStyle":
					run.styleName = globalXmlParser.attr(c, "val");
					break;
				case "vertAlign":
					run.verticalAlign = values.valueOfVertAlign(c, true);
					break;
				default: return false;
			}
			return true;
		});
	}
	parseVmlPicture(elem) {
		const result = {
			type: DomType.VmlPicture,
			children: []
		};
		for (const el of globalXmlParser.elements(elem)) {
			const child = parseVmlElement(el, this);
			child && result.children.push(child);
		}
		return result;
	}
	checkAlternateContent(elem) {
		if (elem.localName != "AlternateContent") return elem;
		var choice = globalXmlParser.element(elem, "Choice");
		if (choice) {
			var requires = globalXmlParser.attr(choice, "Requires");
			var namespaceURI = elem.lookupNamespaceURI(requires);
			if (supportedNamespaceURIs.includes(namespaceURI)) return choice.firstElementChild;
		}
		return globalXmlParser.element(elem, "Fallback")?.firstElementChild;
	}
	parseDrawing(node) {
		for (var n of globalXmlParser.elements(node)) switch (n.localName) {
			case "inline":
			case "anchor": return this.parseDrawingWrapper(n);
		}
	}
	parseDrawingWrapper(node) {
		var result = {
			type: DomType.Drawing,
			children: [],
			cssStyle: {}
		};
		var isAnchor = node.localName == "anchor";
		let wrapType = null;
		let simplePos = globalXmlParser.boolAttr(node, "simplePos");
		globalXmlParser.boolAttr(node, "behindDoc");
		let posX = {
			relative: "page",
			align: "left",
			offset: "0"
		};
		let posY = {
			relative: "page",
			align: "top",
			offset: "0"
		};
		for (var n of globalXmlParser.elements(node)) switch (n.localName) {
			case "simplePos":
				if (simplePos) {
					posX.offset = globalXmlParser.lengthAttr(n, "x", LengthUsage.Emu);
					posY.offset = globalXmlParser.lengthAttr(n, "y", LengthUsage.Emu);
				}
				break;
			case "extent":
				result.cssStyle["width"] = globalXmlParser.lengthAttr(n, "cx", LengthUsage.Emu);
				result.cssStyle["height"] = globalXmlParser.lengthAttr(n, "cy", LengthUsage.Emu);
				break;
			case "positionH":
			case "positionV":
				if (!simplePos) {
					let pos = n.localName == "positionH" ? posX : posY;
					var alignNode = globalXmlParser.element(n, "align");
					var offsetNode = globalXmlParser.element(n, "posOffset");
					pos.relative = globalXmlParser.attr(n, "relativeFrom") ?? pos.relative;
					if (alignNode) pos.align = alignNode.textContent;
					if (offsetNode) pos.offset = convertLength(offsetNode.textContent, LengthUsage.Emu);
				}
				break;
			case "wrapTopAndBottom":
				wrapType = "wrapTopAndBottom";
				break;
			case "wrapNone":
				wrapType = "wrapNone";
				break;
			case "graphic":
				var g = this.parseGraphic(n);
				if (g) result.children.push(g);
				break;
		}
		if (wrapType == "wrapTopAndBottom") {
			result.cssStyle["display"] = "block";
			if (posX.align) {
				result.cssStyle["text-align"] = posX.align;
				result.cssStyle["width"] = "100%";
			}
		} else if (wrapType == "wrapNone") {
			result.cssStyle["display"] = "block";
			result.cssStyle["position"] = "relative";
			result.cssStyle["width"] = "0px";
			result.cssStyle["height"] = "0px";
			if (posX.offset) result.cssStyle["left"] = posX.offset;
			if (posY.offset) result.cssStyle["top"] = posY.offset;
		} else if (isAnchor && (posX.align == "left" || posX.align == "right")) result.cssStyle["float"] = posX.align;
		return result;
	}
	parseGraphic(elem) {
		var graphicData = globalXmlParser.element(elem, "graphicData");
		for (let n of globalXmlParser.elements(graphicData)) switch (n.localName) {
			case "pic": return this.parsePicture(n);
		}
		return null;
	}
	parsePicture(elem) {
		var result = {
			type: DomType.Image,
			src: "",
			cssStyle: {}
		};
		var blipFill = globalXmlParser.element(elem, "blipFill");
		var blip = globalXmlParser.element(blipFill, "blip");
		var srcRect = globalXmlParser.element(blipFill, "srcRect");
		result.src = globalXmlParser.attr(blip, "embed");
		if (srcRect) result.srcRect = [
			globalXmlParser.intAttr(srcRect, "l", 0) / 1e5,
			globalXmlParser.intAttr(srcRect, "t", 0) / 1e5,
			globalXmlParser.intAttr(srcRect, "r", 0) / 1e5,
			globalXmlParser.intAttr(srcRect, "b", 0) / 1e5
		];
		var spPr = globalXmlParser.element(elem, "spPr");
		var xfrm = globalXmlParser.element(spPr, "xfrm");
		result.cssStyle["position"] = "relative";
		if (xfrm) {
			result.rotation = globalXmlParser.intAttr(xfrm, "rot", 0) / 6e4;
			for (var n of globalXmlParser.elements(xfrm)) switch (n.localName) {
				case "ext":
					result.cssStyle["width"] = globalXmlParser.lengthAttr(n, "cx", LengthUsage.Emu);
					result.cssStyle["height"] = globalXmlParser.lengthAttr(n, "cy", LengthUsage.Emu);
					break;
				case "off":
					result.cssStyle["left"] = globalXmlParser.lengthAttr(n, "x", LengthUsage.Emu);
					result.cssStyle["top"] = globalXmlParser.lengthAttr(n, "y", LengthUsage.Emu);
					break;
			}
		}
		return result;
	}
	parseTable(node) {
		var result = {
			type: DomType.Table,
			children: []
		};
		for (const c of globalXmlParser.elements(node)) switch (c.localName) {
			case "tr":
				result.children.push(this.parseTableRow(c));
				break;
			case "tblGrid":
				result.columns = this.parseTableColumns(c);
				break;
			case "tblPr":
				this.parseTableProperties(c, result);
				break;
		}
		return result;
	}
	parseTableColumns(node) {
		var result = [];
		for (const n of globalXmlParser.elements(node)) switch (n.localName) {
			case "gridCol":
				result.push({ width: globalXmlParser.lengthAttr(n, "w") });
				break;
		}
		return result;
	}
	parseTableProperties(elem, table) {
		table.cssStyle = {};
		table.cellStyle = {};
		this.parseDefaultProperties(elem, table.cssStyle, table.cellStyle, (c) => {
			switch (c.localName) {
				case "tblStyle":
					table.styleName = globalXmlParser.attr(c, "val");
					break;
				case "tblLook":
					table.className = values.classNameOftblLook(c);
					break;
				case "tblpPr":
					this.parseTablePosition(c, table);
					break;
				case "tblStyleColBandSize":
					table.colBandSize = globalXmlParser.intAttr(c, "val");
					break;
				case "tblStyleRowBandSize":
					table.rowBandSize = globalXmlParser.intAttr(c, "val");
					break;
				case "hidden":
					table.cssStyle["display"] = "none";
					break;
				default: return false;
			}
			return true;
		});
		switch (table.cssStyle["text-align"]) {
			case "center":
				delete table.cssStyle["text-align"];
				table.cssStyle["margin-left"] = "auto";
				table.cssStyle["margin-right"] = "auto";
				break;
			case "right":
				delete table.cssStyle["text-align"];
				table.cssStyle["margin-left"] = "auto";
				break;
		}
	}
	parseTablePosition(node, table) {
		var topFromText = globalXmlParser.lengthAttr(node, "topFromText");
		var bottomFromText = globalXmlParser.lengthAttr(node, "bottomFromText");
		var rightFromText = globalXmlParser.lengthAttr(node, "rightFromText");
		var leftFromText = globalXmlParser.lengthAttr(node, "leftFromText");
		table.cssStyle["float"] = "left";
		table.cssStyle["margin-bottom"] = values.addSize(table.cssStyle["margin-bottom"], bottomFromText);
		table.cssStyle["margin-left"] = values.addSize(table.cssStyle["margin-left"], leftFromText);
		table.cssStyle["margin-right"] = values.addSize(table.cssStyle["margin-right"], rightFromText);
		table.cssStyle["margin-top"] = values.addSize(table.cssStyle["margin-top"], topFromText);
	}
	parseTableRow(node) {
		var result = {
			type: DomType.Row,
			children: []
		};
		for (const c of globalXmlParser.elements(node)) switch (c.localName) {
			case "tc":
				result.children.push(this.parseTableCell(c));
				break;
			case "trPr":
			case "tblPrEx":
				this.parseTableRowProperties(c, result);
				break;
		}
		return result;
	}
	parseTableRowProperties(elem, row) {
		row.cssStyle = this.parseDefaultProperties(elem, {}, null, (c) => {
			switch (c.localName) {
				case "cnfStyle":
					row.className = values.classNameOfCnfStyle(c);
					break;
				case "tblHeader":
					row.isHeader = globalXmlParser.boolAttr(c, "val");
					break;
				case "gridBefore":
					row.gridBefore = globalXmlParser.intAttr(c, "val");
					break;
				case "gridAfter":
					row.gridAfter = globalXmlParser.intAttr(c, "val");
					break;
				default: return false;
			}
			return true;
		});
	}
	parseTableCell(node) {
		var result = {
			type: DomType.Cell,
			children: []
		};
		for (const c of globalXmlParser.elements(node)) switch (c.localName) {
			case "tbl":
				result.children.push(this.parseTable(c));
				break;
			case "p":
				result.children.push(this.parseParagraph(c));
				break;
			case "tcPr":
				this.parseTableCellProperties(c, result);
				break;
		}
		return result;
	}
	parseTableCellProperties(elem, cell) {
		cell.cssStyle = this.parseDefaultProperties(elem, {}, null, (c) => {
			switch (c.localName) {
				case "gridSpan":
					cell.span = globalXmlParser.intAttr(c, "val", null);
					break;
				case "vMerge":
					cell.verticalMerge = globalXmlParser.attr(c, "val") ?? "continue";
					break;
				case "cnfStyle":
					cell.className = values.classNameOfCnfStyle(c);
					break;
				default: return false;
			}
			return true;
		});
		this.parseTableCellVerticalText(elem, cell);
	}
	parseTableCellVerticalText(elem, cell) {
		const directionMap = {
			"btLr": {
				writingMode: "vertical-rl",
				transform: "rotate(180deg)"
			},
			"lrTb": {
				writingMode: "vertical-lr",
				transform: "none"
			},
			"tbRl": {
				writingMode: "vertical-rl",
				transform: "none"
			}
		};
		for (const c of globalXmlParser.elements(elem)) if (c.localName === "textDirection") {
			const style = directionMap[globalXmlParser.attr(c, "val")] || { writingMode: "horizontal-tb" };
			cell.cssStyle["writing-mode"] = style.writingMode;
			cell.cssStyle["transform"] = style.transform;
		}
	}
	parseDefaultProperties(elem, style = null, childStyle = null, handler = null) {
		style = style || {};
		for (const c of globalXmlParser.elements(elem)) {
			if (handler?.(c)) continue;
			switch (c.localName) {
				case "jc":
					style["text-align"] = values.valueOfJc(c);
					break;
				case "textAlignment":
					style["vertical-align"] = values.valueOfTextAlignment(c);
					break;
				case "color":
					style["color"] = xmlUtil.colorAttr(c, "val", null, autos.color);
					break;
				case "sz":
					style["font-size"] = style["min-height"] = globalXmlParser.lengthAttr(c, "val", LengthUsage.FontSize);
					break;
				case "shd":
					style["background-color"] = xmlUtil.colorAttr(c, "fill", null, autos.shd);
					break;
				case "highlight":
					style["background-color"] = xmlUtil.colorAttr(c, "val", null, autos.highlight);
					break;
				case "vertAlign": break;
				case "position":
					style.verticalAlign = globalXmlParser.lengthAttr(c, "val", LengthUsage.FontSize);
					break;
				case "tcW": if (this.options.ignoreWidth) break;
				case "tblW":
					style["width"] = values.valueOfSize(c, "w");
					break;
				case "trHeight":
					this.parseTrHeight(c, style);
					break;
				case "strike":
					style["text-decoration"] = globalXmlParser.boolAttr(c, "val", true) ? "line-through" : "none";
					break;
				case "b":
					style["font-weight"] = globalXmlParser.boolAttr(c, "val", true) ? "bold" : "normal";
					break;
				case "i":
					style["font-style"] = globalXmlParser.boolAttr(c, "val", true) ? "italic" : "normal";
					break;
				case "caps":
					style["text-transform"] = globalXmlParser.boolAttr(c, "val", true) ? "uppercase" : "none";
					break;
				case "smallCaps":
					style["font-variant"] = globalXmlParser.boolAttr(c, "val", true) ? "small-caps" : "none";
					break;
				case "u":
					this.parseUnderline(c, style);
					break;
				case "ind":
				case "tblInd":
					this.parseIndentation(c, style);
					break;
				case "rFonts":
					this.parseFont(c, style);
					break;
				case "tblBorders":
					this.parseBorderProperties(c, childStyle || style);
					break;
				case "tblCellSpacing":
					style["border-spacing"] = values.valueOfMargin(c);
					style["border-collapse"] = "separate";
					break;
				case "pBdr":
					this.parseBorderProperties(c, style);
					break;
				case "bdr":
					style["border"] = values.valueOfBorder(c);
					break;
				case "tcBorders":
					this.parseBorderProperties(c, style);
					break;
				case "vanish":
					if (globalXmlParser.boolAttr(c, "val", true)) style["display"] = "none";
					break;
				case "kern": break;
				case "noWrap": break;
				case "tblCellMar":
				case "tcMar":
					this.parseMarginProperties(c, childStyle || style);
					break;
				case "tblLayout":
					style["table-layout"] = values.valueOfTblLayout(c);
					break;
				case "vAlign":
					style["vertical-align"] = values.valueOfTextAlignment(c);
					break;
				case "spacing":
					if (elem.localName == "pPr") this.parseSpacing(c, style);
					break;
				case "wordWrap":
					if (globalXmlParser.boolAttr(c, "val")) style["overflow-wrap"] = "break-word";
					break;
				case "suppressAutoHyphens":
					style["hyphens"] = globalXmlParser.boolAttr(c, "val", true) ? "none" : "auto";
					break;
				case "lang":
					style["$lang"] = globalXmlParser.attr(c, "val");
					break;
				case "rtl":
				case "bidi":
					if (globalXmlParser.boolAttr(c, "val", true)) style["direction"] = "rtl";
					break;
				case "bCs":
				case "iCs":
				case "szCs":
				case "tabs":
				case "outlineLvl":
				case "contextualSpacing":
				case "tblStyleColBandSize":
				case "tblStyleRowBandSize":
				case "webHidden":
				case "pageBreakBefore":
				case "suppressLineNumbers":
				case "keepLines":
				case "keepNext":
				case "widowControl":
				case "bidi":
				case "rtl":
				case "noProof": break;
				default:
					if (this.options.debug) console.warn(`DOCX: Unknown document element: ${elem.localName}.${c.localName}`);
					break;
			}
		}
		return style;
	}
	parseUnderline(node, style) {
		var val = globalXmlParser.attr(node, "val");
		if (val == null) return;
		switch (val) {
			case "dash":
			case "dashDotDotHeavy":
			case "dashDotHeavy":
			case "dashedHeavy":
			case "dashLong":
			case "dashLongHeavy":
			case "dotDash":
			case "dotDotDash":
				style["text-decoration"] = "underline dashed";
				break;
			case "dotted":
			case "dottedHeavy":
				style["text-decoration"] = "underline dotted";
				break;
			case "double":
				style["text-decoration"] = "underline double";
				break;
			case "single":
			case "thick":
				style["text-decoration"] = "underline";
				break;
			case "wave":
			case "wavyDouble":
			case "wavyHeavy":
				style["text-decoration"] = "underline wavy";
				break;
			case "words":
				style["text-decoration"] = "underline";
				break;
			case "none":
				style["text-decoration"] = "none";
				break;
		}
		var col = xmlUtil.colorAttr(node, "color");
		if (col) style["text-decoration-color"] = col;
	}
	parseFont(node, style) {
		var fonts = [
			globalXmlParser.attr(node, "ascii"),
			values.themeValue(node, "asciiTheme"),
			globalXmlParser.attr(node, "eastAsia")
		].filter((x) => x).map((x) => encloseFontFamily(x));
		if (fonts.length > 0) style["font-family"] = [...new Set(fonts)].join(", ");
	}
	parseIndentation(node, style) {
		var firstLine = globalXmlParser.lengthAttr(node, "firstLine");
		var hanging = globalXmlParser.lengthAttr(node, "hanging");
		var left = globalXmlParser.lengthAttr(node, "left");
		var start = globalXmlParser.lengthAttr(node, "start");
		var right = globalXmlParser.lengthAttr(node, "right");
		var end = globalXmlParser.lengthAttr(node, "end");
		if (firstLine) style["text-indent"] = firstLine;
		if (hanging) style["text-indent"] = `-${hanging}`;
		if (left || start) style["margin-inline-start"] = left || start;
		if (right || end) style["margin-inline-end"] = right || end;
	}
	parseSpacing(node, style) {
		var before = globalXmlParser.lengthAttr(node, "before");
		var after = globalXmlParser.lengthAttr(node, "after");
		var line = globalXmlParser.intAttr(node, "line", null);
		var lineRule = globalXmlParser.attr(node, "lineRule");
		if (before) style["margin-top"] = before;
		if (after) style["margin-bottom"] = after;
		if (line !== null) switch (lineRule) {
			case "auto":
				style["line-height"] = `${(line / 240).toFixed(2)}`;
				break;
			case "atLeast":
				style["line-height"] = `calc(100% + ${line / 20}pt)`;
				break;
			default:
				style["line-height"] = style["min-height"] = `${line / 20}pt`;
				break;
		}
	}
	parseMarginProperties(node, output) {
		for (const c of globalXmlParser.elements(node)) switch (c.localName) {
			case "left":
				output["padding-left"] = values.valueOfMargin(c);
				break;
			case "right":
				output["padding-right"] = values.valueOfMargin(c);
				break;
			case "top":
				output["padding-top"] = values.valueOfMargin(c);
				break;
			case "bottom":
				output["padding-bottom"] = values.valueOfMargin(c);
				break;
		}
	}
	parseTrHeight(node, output) {
		switch (globalXmlParser.attr(node, "hRule")) {
			case "exact":
				output["height"] = globalXmlParser.lengthAttr(node, "val");
				break;
			case "atLeast":
			default:
				output["height"] = globalXmlParser.lengthAttr(node, "val");
				break;
		}
	}
	parseBorderProperties(node, output) {
		for (const c of globalXmlParser.elements(node)) switch (c.localName) {
			case "start":
			case "left":
				output["border-left"] = values.valueOfBorder(c);
				break;
			case "end":
			case "right":
				output["border-right"] = values.valueOfBorder(c);
				break;
			case "top":
				output["border-top"] = values.valueOfBorder(c);
				break;
			case "bottom":
				output["border-bottom"] = values.valueOfBorder(c);
				break;
		}
	}
};
const knownColors = [
	"black",
	"blue",
	"cyan",
	"darkBlue",
	"darkCyan",
	"darkGray",
	"darkGreen",
	"darkMagenta",
	"darkRed",
	"darkYellow",
	"green",
	"lightGray",
	"magenta",
	"none",
	"red",
	"white",
	"yellow"
];
var xmlUtil = class {
	static colorAttr(node, attrName, defValue = null, autoColor = "black") {
		var v = globalXmlParser.attr(node, attrName);
		if (v) {
			if (v == "auto") return autoColor;
			else if (knownColors.includes(v)) return v;
			return `#${v}`;
		}
		var themeColor = globalXmlParser.attr(node, "themeColor");
		return themeColor ? `var(--docx-${themeColor}-color)` : defValue;
	}
};
var values = class values {
	static themeValue(c, attr) {
		var val = globalXmlParser.attr(c, attr);
		return val ? `var(--docx-${val}-font)` : null;
	}
	static valueOfSize(c, attr) {
		var type = LengthUsage.Dxa;
		switch (globalXmlParser.attr(c, "type")) {
			case "dxa": break;
			case "pct":
				type = LengthUsage.Percent;
				break;
			case "auto": return "auto";
		}
		return globalXmlParser.lengthAttr(c, attr, type);
	}
	static valueOfMargin(c) {
		return globalXmlParser.lengthAttr(c, "w");
	}
	static valueOfBorder(c) {
		var type = values.parseBorderType(globalXmlParser.attr(c, "val"));
		if (type == "none") return "none";
		var color = xmlUtil.colorAttr(c, "color");
		return `${globalXmlParser.lengthAttr(c, "sz", LengthUsage.Border)} ${type} ${color == "auto" ? autos.borderColor : color}`;
	}
	static parseBorderType(type) {
		switch (type) {
			case "single": return "solid";
			case "dashDotStroked": return "solid";
			case "dashed": return "dashed";
			case "dashSmallGap": return "dashed";
			case "dotDash": return "dotted";
			case "dotDotDash": return "dotted";
			case "dotted": return "dotted";
			case "double": return "double";
			case "doubleWave": return "double";
			case "inset": return "inset";
			case "nil": return "none";
			case "none": return "none";
			case "outset": return "outset";
			case "thick": return "solid";
			case "thickThinLargeGap": return "solid";
			case "thickThinMediumGap": return "solid";
			case "thickThinSmallGap": return "solid";
			case "thinThickLargeGap": return "solid";
			case "thinThickMediumGap": return "solid";
			case "thinThickSmallGap": return "solid";
			case "thinThickThinLargeGap": return "solid";
			case "thinThickThinMediumGap": return "solid";
			case "thinThickThinSmallGap": return "solid";
			case "threeDEmboss": return "solid";
			case "threeDEngrave": return "solid";
			case "triple": return "double";
			case "wave": return "solid";
		}
		return "solid";
	}
	static valueOfTblLayout(c) {
		return globalXmlParser.attr(c, "val") == "fixed" ? "fixed" : "auto";
	}
	static classNameOfCnfStyle(c) {
		const val = globalXmlParser.attr(c, "val");
		return [
			"first-row",
			"last-row",
			"first-col",
			"last-col",
			"odd-col",
			"even-col",
			"odd-row",
			"even-row",
			"ne-cell",
			"nw-cell",
			"se-cell",
			"sw-cell"
		].filter((_, i) => val[i] == "1").join(" ");
	}
	static valueOfJc(c) {
		var type = globalXmlParser.attr(c, "val");
		switch (type) {
			case "start":
			case "left": return "left";
			case "center": return "center";
			case "end":
			case "right": return "right";
			case "both": return "justify";
		}
		return type;
	}
	static valueOfVertAlign(c, asTagName = false) {
		var type = globalXmlParser.attr(c, "val");
		switch (type) {
			case "subscript": return "sub";
			case "superscript": return asTagName ? "sup" : "super";
		}
		return asTagName ? null : type;
	}
	static valueOfTextAlignment(c) {
		var type = globalXmlParser.attr(c, "val");
		switch (type) {
			case "auto":
			case "baseline": return "baseline";
			case "top": return "top";
			case "center": return "middle";
			case "bottom": return "bottom";
		}
		return type;
	}
	static addSize(a, b) {
		if (a == null) return b;
		if (b == null) return a;
		return `calc(${a} + ${b})`;
	}
	static classNameOftblLook(c) {
		const val = globalXmlParser.hexAttr(c, "val", 0);
		let className = "";
		if (globalXmlParser.boolAttr(c, "firstRow") || val & 32) className += " first-row";
		if (globalXmlParser.boolAttr(c, "lastRow") || val & 64) className += " last-row";
		if (globalXmlParser.boolAttr(c, "firstColumn") || val & 128) className += " first-col";
		if (globalXmlParser.boolAttr(c, "lastColumn") || val & 256) className += " last-col";
		if (globalXmlParser.boolAttr(c, "noHBand") || val & 512) className += " no-hband";
		if (globalXmlParser.boolAttr(c, "noVBand") || val & 1024) className += " no-vband";
		return className.trim();
	}
};
const defaultTab = {
	pos: 0,
	leader: "none",
	style: "left"
};
const maxTabs = 50;
function computePixelToPoint(container = document.body) {
	const temp = document.createElement("div");
	temp.style.width = "100pt";
	container.appendChild(temp);
	const result = 100 / temp.offsetWidth;
	container.removeChild(temp);
	return result;
}
function updateTabStop(elem, tabs, defaultTabSize, pixelToPoint = 72 / 96) {
	const p = elem.closest("p");
	const ebb = elem.getBoundingClientRect();
	const pbb = p.getBoundingClientRect();
	const pcs = getComputedStyle(p);
	const tabStops = tabs?.length > 0 ? tabs.map((t) => ({
		pos: lengthToPoint(t.position),
		leader: t.leader,
		style: t.style
	})).sort((a, b) => a.pos - b.pos) : [defaultTab];
	const lastTab = tabStops[tabStops.length - 1];
	const pWidthPt = pbb.width * pixelToPoint;
	const size = lengthToPoint(defaultTabSize);
	let pos = lastTab.pos + size;
	if (pos < pWidthPt) for (; pos < pWidthPt && tabStops.length < maxTabs; pos += size) tabStops.push({
		...defaultTab,
		pos
	});
	const marginLeft = parseFloat(pcs.marginLeft);
	const pOffset = pbb.left + marginLeft;
	const left = (ebb.left - pOffset) * pixelToPoint;
	const tab = tabStops.find((t) => t.style != "clear" && t.pos > left);
	if (tab == null) return;
	let width = 1;
	if (tab.style == "right" || tab.style == "center") {
		const tabStops$1 = Array.from(p.querySelectorAll(`.${elem.className}`));
		const nextIdx = tabStops$1.indexOf(elem) + 1;
		const range = document.createRange();
		range.setStart(elem, 1);
		if (nextIdx < tabStops$1.length) range.setEndBefore(tabStops$1[nextIdx]);
		else range.setEndAfter(p);
		const mul = tab.style == "center" ? .5 : 1;
		const nextBB = range.getBoundingClientRect();
		const offset = nextBB.left + mul * nextBB.width - (pbb.left - marginLeft);
		width = tab.pos - offset * pixelToPoint;
	} else width = tab.pos - left;
	elem.innerHTML = "&nbsp;";
	elem.style.textDecoration = "inherit";
	elem.style.wordSpacing = `${width.toFixed(0)}pt`;
	switch (tab.leader) {
		case "dot":
		case "middleDot":
			elem.style.textDecoration = "underline";
			elem.style.textDecorationStyle = "dotted";
			break;
		case "hyphen":
		case "heavy":
		case "underscore":
			elem.style.textDecoration = "underline";
			break;
	}
}
function lengthToPoint(length) {
	return parseFloat(length);
}
const ns = {
	svg: "http://www.w3.org/2000/svg",
	mathML: "http://www.w3.org/1998/Math/MathML"
};
var HtmlRenderer = class {
	constructor(htmlDocument) {
		this.htmlDocument = htmlDocument;
		this.className = "docx";
		this.styleMap = {};
		this.currentPart = null;
		this.tableVerticalMerges = [];
		this.currentVerticalMerge = null;
		this.tableCellPositions = [];
		this.currentCellPosition = null;
		this.footnoteMap = {};
		this.endnoteMap = {};
		this.currentEndnoteIds = [];
		this.usedHederFooterParts = [];
		this.currentTabs = [];
		this.commentMap = {};
		this.tasks = [];
		this.postRenderTasks = [];
	}
	async render(document$1, bodyContainer, styleContainer = null, options) {
		this.document = document$1;
		this.options = options;
		this.className = options.className;
		this.rootSelector = options.inWrapper ? `.${this.className}-wrapper` : ":root";
		this.styleMap = null;
		this.tasks = [];
		if (this.options.renderComments && globalThis.Highlight) this.commentHighlight = new Highlight();
		styleContainer = styleContainer || bodyContainer;
		removeAllElements(styleContainer);
		removeAllElements(bodyContainer);
		styleContainer.appendChild(this.createComment("docxjs library predefined styles"));
		styleContainer.appendChild(this.renderDefaultStyle());
		if (document$1.themePart) {
			styleContainer.appendChild(this.createComment("docxjs document theme values"));
			this.renderTheme(document$1.themePart, styleContainer);
		}
		if (document$1.stylesPart != null) {
			this.styleMap = this.processStyles(document$1.stylesPart.styles);
			styleContainer.appendChild(this.createComment("docxjs document styles"));
			styleContainer.appendChild(this.renderStyles(document$1.stylesPart.styles));
		}
		if (document$1.numberingPart) {
			this.prodessNumberings(document$1.numberingPart.domNumberings);
			styleContainer.appendChild(this.createComment("docxjs document numbering styles"));
			styleContainer.appendChild(this.renderNumbering(document$1.numberingPart.domNumberings, styleContainer));
		}
		if (document$1.footnotesPart) this.footnoteMap = keyBy(document$1.footnotesPart.notes, (x) => x.id);
		if (document$1.endnotesPart) this.endnoteMap = keyBy(document$1.endnotesPart.notes, (x) => x.id);
		if (document$1.settingsPart) this.defaultTabSize = document$1.settingsPart.settings?.defaultTabStop;
		if (!options.ignoreFonts && document$1.fontTablePart) this.renderFontTable(document$1.fontTablePart, styleContainer);
		var sectionElements = this.renderSections(document$1.documentPart.body);
		if (this.options.inWrapper) bodyContainer.appendChild(this.renderWrapper(sectionElements));
		else appendChildren(bodyContainer, sectionElements);
		if (this.commentHighlight && options.renderComments) CSS.highlights.set(`${this.className}-comments`, this.commentHighlight);
		this.postRenderTasks.forEach((t) => t());
		await Promise.allSettled(this.tasks);
		this.refreshTabStops();
	}
	renderTheme(themePart, styleContainer) {
		const variables = {};
		const fontScheme = themePart.theme?.fontScheme;
		if (fontScheme) {
			if (fontScheme.majorFont) variables["--docx-majorHAnsi-font"] = fontScheme.majorFont.latinTypeface;
			if (fontScheme.minorFont) variables["--docx-minorHAnsi-font"] = fontScheme.minorFont.latinTypeface;
		}
		const colorScheme = themePart.theme?.colorScheme;
		if (colorScheme) for (let [k, v] of Object.entries(colorScheme.colors)) variables[`--docx-${k}-color`] = `#${v}`;
		const cssText = this.styleToString(`.${this.className}`, variables);
		styleContainer.appendChild(this.createStyleElement(cssText));
	}
	renderFontTable(fontsPart, styleContainer) {
		for (let f of fontsPart.fonts) for (let ref of f.embedFontRefs) this.tasks.push(this.document.loadFont(ref.id, ref.key).then((fontData) => {
			const cssValues = {
				"font-family": encloseFontFamily(f.name),
				"src": `url(${fontData})`
			};
			if (ref.type == "bold" || ref.type == "boldItalic") cssValues["font-weight"] = "bold";
			if (ref.type == "italic" || ref.type == "boldItalic") cssValues["font-style"] = "italic";
			const cssText = this.styleToString("@font-face", cssValues);
			styleContainer.appendChild(this.createComment(`docxjs ${f.name} font`));
			styleContainer.appendChild(this.createStyleElement(cssText));
		}));
	}
	processStyleName(className) {
		return className ? `${this.className}_${escapeClassName(className)}` : this.className;
	}
	processStyles(styles) {
		const stylesMap = keyBy(styles.filter((x) => x.id != null), (x) => x.id);
		for (const style of styles.filter((x) => x.basedOn)) {
			var baseStyle = stylesMap[style.basedOn];
			if (baseStyle) {
				style.paragraphProps = mergeDeep(style.paragraphProps, baseStyle.paragraphProps);
				style.runProps = mergeDeep(style.runProps, baseStyle.runProps);
				for (const baseValues of baseStyle.styles) {
					const styleValues = style.styles.find((x) => x.target == baseValues.target);
					if (styleValues) this.copyStyleProperties(baseValues.values, styleValues.values);
					else style.styles.push({
						...baseValues,
						values: { ...baseValues.values }
					});
				}
			} else if (this.options.debug) console.warn(`Can't find base style ${style.basedOn}`);
		}
		for (let style of styles) style.cssName = this.processStyleName(style.id);
		return stylesMap;
	}
	prodessNumberings(numberings) {
		for (let num of numberings.filter((n) => n.pStyleName)) {
			const style = this.findStyle(num.pStyleName);
			if (style?.paragraphProps?.numbering) style.paragraphProps.numbering.level = num.level;
		}
	}
	processElement(element) {
		if (element.children) for (var e of element.children) {
			e.parent = element;
			if (e.type == DomType.Table) this.processTable(e);
			else this.processElement(e);
		}
	}
	processTable(table) {
		for (var r of table.children) for (var c of r.children) {
			c.cssStyle = this.copyStyleProperties(table.cellStyle, c.cssStyle, [
				"border-left",
				"border-right",
				"border-top",
				"border-bottom",
				"padding-left",
				"padding-right",
				"padding-top",
				"padding-bottom"
			]);
			this.processElement(c);
		}
	}
	copyStyleProperties(input, output, attrs = null) {
		if (!input) return output;
		if (output == null) output = {};
		if (attrs == null) attrs = Object.getOwnPropertyNames(input);
		for (var key of attrs) if (input.hasOwnProperty(key) && !output.hasOwnProperty(key)) output[key] = input[key];
		return output;
	}
	createPageElement(className, props) {
		var elem = this.createElement("section", { className });
		if (props) {
			if (props.pageMargins) {
				elem.style.paddingLeft = props.pageMargins.left;
				elem.style.paddingRight = props.pageMargins.right;
				elem.style.paddingTop = props.pageMargins.top;
				elem.style.paddingBottom = props.pageMargins.bottom;
			}
			if (props.pageSize) {
				if (!this.options.ignoreWidth) elem.style.width = props.pageSize.width;
				if (!this.options.ignoreHeight) elem.style.minHeight = props.pageSize.height;
			}
		}
		return elem;
	}
	createSectionContent(props) {
		var elem = this.createElement("article");
		if (props.columns && props.columns.numberOfColumns) {
			elem.style.columnCount = `${props.columns.numberOfColumns}`;
			elem.style.columnGap = props.columns.space;
			if (props.columns.separator) elem.style.columnRule = "1px solid black";
		}
		return elem;
	}
	renderSections(document$1) {
		const result = [];
		this.processElement(document$1);
		const sections = this.splitBySection(document$1.children, document$1.props);
		const pages = this.groupByPageBreaks(sections);
		let prevProps = null;
		for (let i = 0, l = pages.length; i < l; i++) {
			this.currentFootnoteIds = [];
			let props = pages[i][0].sectProps;
			const pageElement = this.createPageElement(this.className, props);
			this.renderStyleValues(document$1.cssStyle, pageElement);
			this.options.renderHeaders && this.renderHeaderFooter(props.headerRefs, props, result.length, prevProps != props, pageElement);
			for (const sect of pages[i]) {
				var contentElement = this.createSectionContent(sect.sectProps);
				this.renderElements(sect.elements, contentElement);
				pageElement.appendChild(contentElement);
				props = sect.sectProps;
			}
			if (this.options.renderFootnotes) this.renderNotes(this.currentFootnoteIds, this.footnoteMap, pageElement);
			if (this.options.renderEndnotes && i == l - 1) this.renderNotes(this.currentEndnoteIds, this.endnoteMap, pageElement);
			this.options.renderFooters && this.renderHeaderFooter(props.footerRefs, props, result.length, prevProps != props, pageElement);
			result.push(pageElement);
			prevProps = props;
		}
		return result;
	}
	renderHeaderFooter(refs, props, page, firstOfSection, into) {
		if (!refs) return;
		var ref = (props.titlePage && firstOfSection ? refs.find((x) => x.type == "first") : null) ?? (page % 2 == 1 ? refs.find((x) => x.type == "even") : null) ?? refs.find((x) => x.type == "default");
		var part = ref && this.document.findPartByRelId(ref.id, this.document.documentPart);
		if (part) {
			this.currentPart = part;
			if (!this.usedHederFooterParts.includes(part.path)) {
				this.processElement(part.rootElement);
				this.usedHederFooterParts.push(part.path);
			}
			const [el] = this.renderElements([part.rootElement], into);
			if (props?.pageMargins) {
				if (part.rootElement.type === DomType.Header) {
					el.style.marginTop = `calc(${props.pageMargins.header} - ${props.pageMargins.top})`;
					el.style.minHeight = `calc(${props.pageMargins.top} - ${props.pageMargins.header})`;
				} else if (part.rootElement.type === DomType.Footer) {
					el.style.marginBottom = `calc(${props.pageMargins.footer} - ${props.pageMargins.bottom})`;
					el.style.minHeight = `calc(${props.pageMargins.bottom} - ${props.pageMargins.footer})`;
				}
			}
			this.currentPart = null;
		}
	}
	isPageBreakElement(elem) {
		if (elem.type != DomType.Break) return false;
		if (elem.break == "lastRenderedPageBreak") return !this.options.ignoreLastRenderedPageBreak;
		return elem.break == "page";
	}
	isPageBreakSection(prev, next) {
		if (!prev) return false;
		if (!next) return false;
		return prev.pageSize?.orientation != next.pageSize?.orientation || prev.pageSize?.width != next.pageSize?.width || prev.pageSize?.height != next.pageSize?.height;
	}
	splitBySection(elements, defaultProps) {
		var current = {
			sectProps: null,
			elements: [],
			pageBreak: false
		};
		var result = [current];
		for (let elem of elements) {
			if (elem.type == DomType.Paragraph) {
				if (this.findStyle(elem.styleName)?.paragraphProps?.pageBreakBefore) {
					current.sectProps = sectProps;
					current.pageBreak = true;
					current = {
						sectProps: null,
						elements: [],
						pageBreak: false
					};
					result.push(current);
				}
			}
			current.elements.push(elem);
			if (elem.type == DomType.Paragraph) {
				const p = elem;
				var sectProps = p.sectionProps;
				var pBreakIndex = -1;
				var rBreakIndex = -1;
				if (this.options.breakPages && p.children) pBreakIndex = p.children.findIndex((r) => {
					rBreakIndex = r.children?.findIndex(this.isPageBreakElement.bind(this)) ?? -1;
					return rBreakIndex != -1;
				});
				if (sectProps || pBreakIndex != -1) {
					current.sectProps = sectProps;
					current.pageBreak = pBreakIndex != -1;
					current = {
						sectProps: null,
						elements: [],
						pageBreak: false
					};
					result.push(current);
				}
				if (pBreakIndex != -1) {
					let breakRun = p.children[pBreakIndex];
					let splitRun = rBreakIndex < breakRun.children.length - 1;
					if (pBreakIndex < p.children.length - 1 || splitRun) {
						var children = elem.children;
						var newParagraph = {
							...elem,
							children: children.slice(pBreakIndex)
						};
						elem.children = children.slice(0, pBreakIndex);
						current.elements.push(newParagraph);
						if (splitRun) {
							let runChildren = breakRun.children;
							let newRun = {
								...breakRun,
								children: runChildren.slice(0, rBreakIndex)
							};
							elem.children.push(newRun);
							breakRun.children = runChildren.slice(rBreakIndex);
						}
					}
				}
			}
		}
		let currentSectProps = null;
		for (let i = result.length - 1; i >= 0; i--) if (result[i].sectProps == null) result[i].sectProps = currentSectProps ?? defaultProps;
		else currentSectProps = result[i].sectProps;
		return result;
	}
	groupByPageBreaks(sections) {
		let current = [];
		let prev;
		const result = [current];
		for (let s of sections) {
			current.push(s);
			if (this.options.ignoreLastRenderedPageBreak || s.pageBreak || this.isPageBreakSection(prev, s.sectProps)) result.push(current = []);
			prev = s.sectProps;
		}
		return result.filter((x) => x.length > 0);
	}
	renderWrapper(children) {
		return this.createElement("div", { className: `${this.className}-wrapper` }, children);
	}
	renderDefaultStyle() {
		var c = this.className;
		var wrapperStyle = `
.${c}-wrapper { background: gray; padding: 30px; padding-bottom: 0px; display: flex; flex-flow: column; align-items: center; } 
.${c}-wrapper>section.${c} { background: white; box-shadow: 0 0 10px rgba(0, 0, 0, 0.5); margin-bottom: 30px; }`;
		if (this.options.hideWrapperOnPrint) wrapperStyle = `@media not print { ${wrapperStyle} }`;
		var styleText = `${wrapperStyle}
.${c} { color: black; hyphens: auto; text-underline-position: from-font; }
section.${c} { box-sizing: border-box; display: flex; flex-flow: column nowrap; position: relative; overflow: hidden; }
section.${c}>article { margin-bottom: auto; z-index: 1; }
section.${c}>footer { z-index: 1; }
.${c} table { border-collapse: collapse; }
.${c} table td, .${c} table th { vertical-align: top; }
.${c} p { margin: 0pt; min-height: 1em; }
.${c} span { white-space: pre-wrap; overflow-wrap: break-word; }
.${c} a { color: inherit; text-decoration: inherit; }
.${c} svg { fill: transparent; }
`;
		if (this.options.renderComments) styleText += `
.${c}-comment-ref { cursor: default; }
.${c}-comment-popover { display: none; z-index: 1000; padding: 0.5rem; background: white; position: absolute; box-shadow: 0 0 0.25rem rgba(0, 0, 0, 0.25); width: 30ch; }
.${c}-comment-ref:hover~.${c}-comment-popover { display: block; }
.${c}-comment-author,.${c}-comment-date { font-size: 0.875rem; color: #888; }
`;
		return this.createStyleElement(styleText);
	}
	renderNumbering(numberings, styleContainer) {
		var styleText = "";
		var resetCounters = [];
		for (var num of numberings) {
			var selector = `p.${this.numberingClass(num.id, num.level)}`;
			var listStyleType = "none";
			if (num.bullet) {
				let valiable = `--${this.className}-${num.bullet.src}`.toLowerCase();
				styleText += this.styleToString(`${selector}:before`, {
					"content": "' '",
					"display": "inline-block",
					"background": `var(${valiable})`
				}, num.bullet.style);
				this.tasks.push(this.document.loadNumberingImage(num.bullet.src).then((data) => {
					var text = `${this.rootSelector} { ${valiable}: url(${data}) }`;
					styleContainer.appendChild(this.createStyleElement(text));
				}));
			} else if (num.levelText) {
				let counter = this.numberingCounter(num.id, num.level);
				const counterReset = counter + " " + (num.start - 1);
				if (num.level > 0) styleText += this.styleToString(`p.${this.numberingClass(num.id, num.level - 1)}`, { "counter-set": counterReset });
				resetCounters.push(counterReset);
				styleText += this.styleToString(`${selector}:before`, {
					"content": this.levelTextToContent(num.levelText, num.suff, num.id, this.numFormatToCssValue(num.format)),
					"counter-increment": counter,
					...num.rStyle
				});
			} else listStyleType = this.numFormatToCssValue(num.format);
			styleText += this.styleToString(selector, {
				"display": "list-item",
				"list-style-position": "inside",
				"list-style-type": listStyleType,
				...num.pStyle
			});
		}
		if (resetCounters.length > 0) styleText += this.styleToString(this.rootSelector, { "counter-reset": resetCounters.join(" ") });
		return this.createStyleElement(styleText);
	}
	renderStyles(styles) {
		var styleText = "";
		const stylesMap = this.styleMap;
		const defautStyles = keyBy(styles.filter((s) => s.isDefault), (s) => s.target);
		for (const style of styles) {
			var subStyles = style.styles;
			if (style.linked) {
				var linkedStyle = style.linked && stylesMap[style.linked];
				if (linkedStyle) subStyles = subStyles.concat(linkedStyle.styles);
				else if (this.options.debug) console.warn(`Can't find linked style ${style.linked}`);
			}
			for (const subStyle of subStyles) {
				var selector = `${style.target ?? ""}.${style.cssName}`;
				if (style.target != subStyle.target) selector += ` ${subStyle.target}`;
				if (defautStyles[style.target] == style) selector = `.${this.className} ${style.target}, ` + selector;
				styleText += this.styleToString(selector, subStyle.values);
			}
		}
		return this.createStyleElement(styleText);
	}
	renderNotes(noteIds, notesMap, into) {
		var notes = noteIds.map((id) => notesMap[id]).filter((x) => x);
		if (notes.length > 0) {
			var result = this.createElement("ol", null, this.renderElements(notes));
			into.appendChild(result);
		}
	}
	renderElement(elem) {
		switch (elem.type) {
			case DomType.Paragraph: return this.renderParagraph(elem);
			case DomType.BookmarkStart: return this.renderBookmarkStart(elem);
			case DomType.BookmarkEnd: return null;
			case DomType.Run: return this.renderRun(elem);
			case DomType.Table: return this.renderTable(elem);
			case DomType.Row: return this.renderTableRow(elem);
			case DomType.Cell: return this.renderTableCell(elem);
			case DomType.Hyperlink: return this.renderHyperlink(elem);
			case DomType.SmartTag: return this.renderSmartTag(elem);
			case DomType.Drawing: return this.renderDrawing(elem);
			case DomType.Image: return this.renderImage(elem);
			case DomType.Text: return this.renderText(elem);
			case DomType.Text: return this.renderText(elem);
			case DomType.DeletedText: return this.renderDeletedText(elem);
			case DomType.Tab: return this.renderTab(elem);
			case DomType.Symbol: return this.renderSymbol(elem);
			case DomType.Break: return this.renderBreak(elem);
			case DomType.Footer: return this.renderContainer(elem, "footer");
			case DomType.Header: return this.renderContainer(elem, "header");
			case DomType.Footnote:
			case DomType.Endnote: return this.renderContainer(elem, "li");
			case DomType.FootnoteReference: return this.renderFootnoteReference(elem);
			case DomType.EndnoteReference: return this.renderEndnoteReference(elem);
			case DomType.NoBreakHyphen: return this.createElement("wbr");
			case DomType.VmlPicture: return this.renderVmlPicture(elem);
			case DomType.VmlElement: return this.renderVmlElement(elem);
			case DomType.MmlMath: return this.renderContainerNS(elem, ns.mathML, "math", { xmlns: ns.mathML });
			case DomType.MmlMathParagraph: return this.renderContainer(elem, "span");
			case DomType.MmlFraction: return this.renderContainerNS(elem, ns.mathML, "mfrac");
			case DomType.MmlBase: return this.renderContainerNS(elem, ns.mathML, elem.parent.type == DomType.MmlMatrixRow ? "mtd" : "mrow");
			case DomType.MmlNumerator:
			case DomType.MmlDenominator:
			case DomType.MmlFunction:
			case DomType.MmlLimit:
			case DomType.MmlBox: return this.renderContainerNS(elem, ns.mathML, "mrow");
			case DomType.MmlGroupChar: return this.renderMmlGroupChar(elem);
			case DomType.MmlLimitLower: return this.renderContainerNS(elem, ns.mathML, "munder");
			case DomType.MmlMatrix: return this.renderContainerNS(elem, ns.mathML, "mtable");
			case DomType.MmlMatrixRow: return this.renderContainerNS(elem, ns.mathML, "mtr");
			case DomType.MmlRadical: return this.renderMmlRadical(elem);
			case DomType.MmlSuperscript: return this.renderContainerNS(elem, ns.mathML, "msup");
			case DomType.MmlSubscript: return this.renderContainerNS(elem, ns.mathML, "msub");
			case DomType.MmlDegree:
			case DomType.MmlSuperArgument:
			case DomType.MmlSubArgument: return this.renderContainerNS(elem, ns.mathML, "mn");
			case DomType.MmlFunctionName: return this.renderContainerNS(elem, ns.mathML, "ms");
			case DomType.MmlDelimiter: return this.renderMmlDelimiter(elem);
			case DomType.MmlRun: return this.renderMmlRun(elem);
			case DomType.MmlNary: return this.renderMmlNary(elem);
			case DomType.MmlPreSubSuper: return this.renderMmlPreSubSuper(elem);
			case DomType.MmlBar: return this.renderMmlBar(elem);
			case DomType.MmlEquationArray: return this.renderMllList(elem);
			case DomType.Inserted: return this.renderInserted(elem);
			case DomType.Deleted: return this.renderDeleted(elem);
			case DomType.CommentRangeStart: return this.renderCommentRangeStart(elem);
			case DomType.CommentRangeEnd: return this.renderCommentRangeEnd(elem);
			case DomType.CommentReference: return this.renderCommentReference(elem);
			case DomType.AltChunk: return this.renderAltChunk(elem);
		}
		return null;
	}
	renderElements(elems, into) {
		if (elems == null) return null;
		var result = elems.flatMap((e) => this.renderElement(e)).filter((e) => e != null);
		if (into) appendChildren(into, result);
		return result;
	}
	renderContainer(elem, tagName, props) {
		return this.createElement(tagName, props, this.renderElements(elem.children));
	}
	renderContainerNS(elem, ns$2, tagName, props) {
		return this.createElementNS(ns$2, tagName, props, this.renderElements(elem.children));
	}
	renderParagraph(elem) {
		var result = this.renderContainer(elem, "p");
		const style = this.findStyle(elem.styleName);
		elem.tabs ?? (elem.tabs = style?.paragraphProps?.tabs);
		this.renderClass(elem, result);
		this.renderStyleValues(elem.cssStyle, result);
		this.renderCommonProperties(result.style, elem);
		const numbering = elem.numbering ?? style?.paragraphProps?.numbering;
		if (numbering) result.classList.add(this.numberingClass(numbering.id, numbering.level));
		return result;
	}
	renderRunProperties(style, props) {
		this.renderCommonProperties(style, props);
	}
	renderCommonProperties(style, props) {
		if (props == null) return;
		if (props.color) style["color"] = props.color;
		if (props.fontSize) style["font-size"] = props.fontSize;
	}
	renderHyperlink(elem) {
		var result = this.renderContainer(elem, "a");
		this.renderStyleValues(elem.cssStyle, result);
		let href = "";
		if (elem.id) href = this.document.documentPart.rels.find((it) => it.id == elem.id && it.targetMode === "External")?.target ?? href;
		if (elem.anchor) href += `#${elem.anchor}`;
		result.href = href;
		return result;
	}
	renderSmartTag(elem) {
		return this.renderContainer(elem, "span");
	}
	renderCommentRangeStart(commentStart) {
		if (!this.options.renderComments) return null;
		const rng = new Range();
		this.commentHighlight?.add(rng);
		const result = this.createComment(`start of comment #${commentStart.id}`);
		this.later(() => rng.setStart(result, 0));
		this.commentMap[commentStart.id] = rng;
		return result;
	}
	renderCommentRangeEnd(commentEnd) {
		if (!this.options.renderComments) return null;
		const rng = this.commentMap[commentEnd.id];
		const result = this.createComment(`end of comment #${commentEnd.id}`);
		this.later(() => rng?.setEnd(result, 0));
		return result;
	}
	renderCommentReference(commentRef) {
		if (!this.options.renderComments) return null;
		var comment = this.document.commentsPart?.commentMap[commentRef.id];
		if (!comment) return null;
		const frg = new DocumentFragment();
		const commentRefEl = this.createElement("span", { className: `${this.className}-comment-ref` }, ["💬"]);
		const commentsContainerEl = this.createElement("div", { className: `${this.className}-comment-popover` });
		this.renderCommentContent(comment, commentsContainerEl);
		frg.appendChild(this.createComment(`comment #${comment.id} by ${comment.author} on ${comment.date}`));
		frg.appendChild(commentRefEl);
		frg.appendChild(commentsContainerEl);
		return frg;
	}
	renderAltChunk(elem) {
		if (!this.options.renderAltChunks) return null;
		var result = this.createElement("iframe");
		this.tasks.push(this.document.loadAltChunk(elem.id, this.currentPart).then((x) => {
			result.srcdoc = x;
		}));
		return result;
	}
	renderCommentContent(comment, container) {
		container.appendChild(this.createElement("div", { className: `${this.className}-comment-author` }, [comment.author]));
		container.appendChild(this.createElement("div", { className: `${this.className}-comment-date` }, [new Date(comment.date).toLocaleString()]));
		this.renderElements(comment.children, container);
	}
	renderDrawing(elem) {
		var result = this.renderContainer(elem, "div");
		result.style.display = "inline-block";
		result.style.position = "relative";
		result.style.textIndent = "0px";
		this.renderStyleValues(elem.cssStyle, result);
		return result;
	}
	renderImage(elem) {
		let result = this.createElement("img");
		let transform = elem.cssStyle?.transform;
		this.renderStyleValues(elem.cssStyle, result);
		if (elem.srcRect && elem.srcRect.some((x) => x != 0)) {
			var [left, top, right, bottom] = elem.srcRect;
			transform = `scale(${1 / (1 - left - right)}, ${1 / (1 - top - bottom)})`;
			result.style["clip-path"] = `rect(${(100 * top).toFixed(2)}% ${(100 * (1 - right)).toFixed(2)}% ${(100 * (1 - bottom)).toFixed(2)}% ${(100 * left).toFixed(2)}%)`;
		}
		if (elem.rotation) transform = `rotate(${elem.rotation}deg) ${transform ?? ""}`;
		result.style.transform = transform?.trim();
		if (this.document) this.tasks.push(this.document.loadDocumentImage(elem.src, this.currentPart).then((x) => {
			result.src = x;
		}));
		return result;
	}
	renderText(elem) {
		return this.htmlDocument.createTextNode(elem.text);
	}
	renderDeletedText(elem) {
		return this.options.renderChanges ? this.renderText(elem) : null;
	}
	renderBreak(elem) {
		if (elem.break == "textWrapping") return this.createElement("br");
		return null;
	}
	renderInserted(elem) {
		if (this.options.renderChanges) return this.renderContainer(elem, "ins");
		return this.renderElements(elem.children);
	}
	renderDeleted(elem) {
		if (this.options.renderChanges) return this.renderContainer(elem, "del");
		return null;
	}
	renderSymbol(elem) {
		var span = this.createElement("span");
		span.style.fontFamily = elem.font;
		span.innerHTML = `&#x${elem.char};`;
		return span;
	}
	renderFootnoteReference(elem) {
		var result = this.createElement("sup");
		this.currentFootnoteIds.push(elem.id);
		result.textContent = `${this.currentFootnoteIds.length}`;
		return result;
	}
	renderEndnoteReference(elem) {
		var result = this.createElement("sup");
		this.currentEndnoteIds.push(elem.id);
		result.textContent = `${this.currentEndnoteIds.length}`;
		return result;
	}
	renderTab(elem) {
		var tabSpan = this.createElement("span");
		tabSpan.innerHTML = "&emsp;";
		if (this.options.experimental) {
			tabSpan.className = this.tabStopClass();
			var stops = findParent(elem, DomType.Paragraph)?.tabs;
			this.currentTabs.push({
				stops,
				span: tabSpan
			});
		}
		return tabSpan;
	}
	renderBookmarkStart(elem) {
		return this.createElement("span", { id: elem.name });
	}
	renderRun(elem) {
		if (elem.fieldRun) return null;
		const result = this.createElement("span");
		if (elem.id) result.id = elem.id;
		this.renderClass(elem, result);
		this.renderStyleValues(elem.cssStyle, result);
		if (elem.verticalAlign) {
			const wrapper = this.createElement(elem.verticalAlign);
			this.renderElements(elem.children, wrapper);
			result.appendChild(wrapper);
		} else this.renderElements(elem.children, result);
		return result;
	}
	renderTable(elem) {
		let result = this.createElement("table");
		this.tableCellPositions.push(this.currentCellPosition);
		this.tableVerticalMerges.push(this.currentVerticalMerge);
		this.currentVerticalMerge = {};
		this.currentCellPosition = {
			col: 0,
			row: 0
		};
		if (elem.columns) result.appendChild(this.renderTableColumns(elem.columns));
		this.renderClass(elem, result);
		this.renderElements(elem.children, result);
		this.renderStyleValues(elem.cssStyle, result);
		this.currentVerticalMerge = this.tableVerticalMerges.pop();
		this.currentCellPosition = this.tableCellPositions.pop();
		return result;
	}
	renderTableColumns(columns) {
		let result = this.createElement("colgroup");
		for (let col of columns) {
			let colElem = this.createElement("col");
			if (col.width) colElem.style.width = col.width;
			result.appendChild(colElem);
		}
		return result;
	}
	renderTableRow(elem) {
		let result = this.createElement("tr");
		this.currentCellPosition.col = 0;
		if (elem.gridBefore) result.appendChild(this.renderTableCellPlaceholder(elem.gridBefore));
		this.renderClass(elem, result);
		this.renderElements(elem.children, result);
		this.renderStyleValues(elem.cssStyle, result);
		if (elem.gridAfter) result.appendChild(this.renderTableCellPlaceholder(elem.gridAfter));
		this.currentCellPosition.row++;
		return result;
	}
	renderTableCellPlaceholder(colSpan) {
		const result = this.createElement("td", { colSpan });
		result.style["border"] = "none";
		return result;
	}
	renderTableCell(elem) {
		let result = this.renderContainer(elem, "td");
		const key = this.currentCellPosition.col;
		if (elem.verticalMerge) {
			if (elem.verticalMerge == "restart") {
				this.currentVerticalMerge[key] = result;
				result.rowSpan = 1;
			} else if (this.currentVerticalMerge[key]) {
				this.currentVerticalMerge[key].rowSpan += 1;
				result.style.display = "none";
			}
		} else this.currentVerticalMerge[key] = null;
		this.renderClass(elem, result);
		this.renderStyleValues(elem.cssStyle, result);
		if (elem.span) result.colSpan = elem.span;
		this.currentCellPosition.col += result.colSpan;
		return result;
	}
	renderVmlPicture(elem) {
		return this.renderContainer(elem, "div");
	}
	renderVmlElement(elem) {
		var container = this.createSvgElement("svg");
		container.setAttribute("style", elem.cssStyleText);
		const result = this.renderVmlChildElement(elem);
		if (elem.imageHref?.id) this.tasks.push(this.document?.loadDocumentImage(elem.imageHref.id, this.currentPart).then((x) => result.setAttribute("href", x)));
		container.appendChild(result);
		requestAnimationFrame(() => {
			const bb = container.firstElementChild.getBBox();
			container.setAttribute("width", `${Math.ceil(bb.x + bb.width)}`);
			container.setAttribute("height", `${Math.ceil(bb.y + bb.height)}`);
		});
		return container;
	}
	renderVmlChildElement(elem) {
		const result = this.createSvgElement(elem.tagName);
		Object.entries(elem.attrs).forEach(([k, v]) => result.setAttribute(k, v));
		for (let child of elem.children) if (child.type == DomType.VmlElement) result.appendChild(this.renderVmlChildElement(child));
		else result.appendChild(...asArray(this.renderElement(child)));
		return result;
	}
	renderMmlRadical(elem) {
		const base = elem.children.find((el) => el.type == DomType.MmlBase);
		if (elem.props?.hideDegree) return this.createElementNS(ns.mathML, "msqrt", null, this.renderElements([base]));
		const degree = elem.children.find((el) => el.type == DomType.MmlDegree);
		return this.createElementNS(ns.mathML, "mroot", null, this.renderElements([base, degree]));
	}
	renderMmlDelimiter(elem) {
		const children = [];
		children.push(this.createElementNS(ns.mathML, "mo", null, [elem.props.beginChar ?? "("]));
		children.push(...this.renderElements(elem.children));
		children.push(this.createElementNS(ns.mathML, "mo", null, [elem.props.endChar ?? ")"]));
		return this.createElementNS(ns.mathML, "mrow", null, children);
	}
	renderMmlNary(elem) {
		const children = [];
		const grouped = keyBy(elem.children, (x) => x.type);
		const sup = grouped[DomType.MmlSuperArgument];
		const sub = grouped[DomType.MmlSubArgument];
		const supElem = sup ? this.createElementNS(ns.mathML, "mo", null, asArray(this.renderElement(sup))) : null;
		const subElem = sub ? this.createElementNS(ns.mathML, "mo", null, asArray(this.renderElement(sub))) : null;
		const charElem = this.createElementNS(ns.mathML, "mo", null, [elem.props?.char ?? "∫"]);
		if (supElem || subElem) children.push(this.createElementNS(ns.mathML, "munderover", null, [
			charElem,
			subElem,
			supElem
		]));
		else if (supElem) children.push(this.createElementNS(ns.mathML, "mover", null, [charElem, supElem]));
		else if (subElem) children.push(this.createElementNS(ns.mathML, "munder", null, [charElem, subElem]));
		else children.push(charElem);
		children.push(...this.renderElements(grouped[DomType.MmlBase].children));
		return this.createElementNS(ns.mathML, "mrow", null, children);
	}
	renderMmlPreSubSuper(elem) {
		const children = [];
		const grouped = keyBy(elem.children, (x) => x.type);
		const sup = grouped[DomType.MmlSuperArgument];
		const sub = grouped[DomType.MmlSubArgument];
		const supElem = sup ? this.createElementNS(ns.mathML, "mo", null, asArray(this.renderElement(sup))) : null;
		const subElem = sub ? this.createElementNS(ns.mathML, "mo", null, asArray(this.renderElement(sub))) : null;
		const stubElem = this.createElementNS(ns.mathML, "mo", null);
		children.push(this.createElementNS(ns.mathML, "msubsup", null, [
			stubElem,
			subElem,
			supElem
		]));
		children.push(...this.renderElements(grouped[DomType.MmlBase].children));
		return this.createElementNS(ns.mathML, "mrow", null, children);
	}
	renderMmlGroupChar(elem) {
		const tagName = elem.props.verticalJustification === "bot" ? "mover" : "munder";
		const result = this.renderContainerNS(elem, ns.mathML, tagName);
		if (elem.props.char) result.appendChild(this.createElementNS(ns.mathML, "mo", null, [elem.props.char]));
		return result;
	}
	renderMmlBar(elem) {
		const result = this.renderContainerNS(elem, ns.mathML, "mrow");
		switch (elem.props.position) {
			case "top":
				result.style.textDecoration = "overline";
				break;
			case "bottom":
				result.style.textDecoration = "underline";
				break;
		}
		return result;
	}
	renderMmlRun(elem) {
		const result = this.createElementNS(ns.mathML, "ms", null, this.renderElements(elem.children));
		this.renderClass(elem, result);
		this.renderStyleValues(elem.cssStyle, result);
		return result;
	}
	renderMllList(elem) {
		const result = this.createElementNS(ns.mathML, "mtable");
		this.renderClass(elem, result);
		this.renderStyleValues(elem.cssStyle, result);
		for (let child of this.renderElements(elem.children)) result.appendChild(this.createElementNS(ns.mathML, "mtr", null, [this.createElementNS(ns.mathML, "mtd", null, [child])]));
		return result;
	}
	renderStyleValues(style, ouput) {
		for (let k in style) if (k.startsWith("$")) ouput.setAttribute(k.slice(1), style[k]);
		else ouput.style[k] = style[k];
	}
	renderClass(input, ouput) {
		if (input.className) ouput.className = input.className;
		if (input.styleName) ouput.classList.add(this.processStyleName(input.styleName));
	}
	findStyle(styleName) {
		return styleName && this.styleMap?.[styleName];
	}
	numberingClass(id, lvl) {
		return `${this.className}-num-${id}-${lvl}`;
	}
	tabStopClass() {
		return `${this.className}-tab-stop`;
	}
	styleToString(selectors, values$1, cssText = null) {
		let result = `${selectors} {\r\n`;
		for (const key in values$1) {
			if (key.startsWith("$")) continue;
			result += `  ${key}: ${values$1[key]};\r\n`;
		}
		if (cssText) result += cssText;
		return result + "}\r\n";
	}
	numberingCounter(id, lvl) {
		return `${this.className}-num-${id}-${lvl}`;
	}
	levelTextToContent(text, suff, id, numformat) {
		return `"${text.replace(/%\d*/g, (s) => {
			let lvl = parseInt(s.substring(1), 10) - 1;
			return `"counter(${this.numberingCounter(id, lvl)}, ${numformat})"`;
		})}${{
			"tab": "\\9",
			"space": "\\a0"
		}[suff] ?? ""}"`;
	}
	numFormatToCssValue(format) {
		return {
			none: "none",
			bullet: "disc",
			decimal: "decimal",
			lowerLetter: "lower-alpha",
			upperLetter: "upper-alpha",
			lowerRoman: "lower-roman",
			upperRoman: "upper-roman",
			decimalZero: "decimal-leading-zero",
			aiueo: "katakana",
			aiueoFullWidth: "katakana",
			chineseCounting: "simp-chinese-informal",
			chineseCountingThousand: "simp-chinese-informal",
			chineseLegalSimplified: "simp-chinese-formal",
			chosung: "hangul-consonant",
			ideographDigital: "cjk-ideographic",
			ideographTraditional: "cjk-heavenly-stem",
			ideographLegalTraditional: "trad-chinese-formal",
			ideographZodiac: "cjk-earthly-branch",
			iroha: "katakana-iroha",
			irohaFullWidth: "katakana-iroha",
			japaneseCounting: "japanese-informal",
			japaneseDigitalTenThousand: "cjk-decimal",
			japaneseLegal: "japanese-formal",
			thaiNumbers: "thai",
			koreanCounting: "korean-hangul-formal",
			koreanDigital: "korean-hangul-formal",
			koreanDigital2: "korean-hanja-informal",
			hebrew1: "hebrew",
			hebrew2: "hebrew",
			hindiNumbers: "devanagari",
			ganada: "hangul",
			taiwaneseCounting: "cjk-ideographic",
			taiwaneseCountingThousand: "cjk-ideographic",
			taiwaneseDigital: "cjk-decimal"
		}[format] ?? format;
	}
	refreshTabStops() {
		if (!this.options.experimental) return;
		setTimeout(() => {
			const pixelToPoint = computePixelToPoint();
			for (let tab of this.currentTabs) updateTabStop(tab.span, tab.stops, this.defaultTabSize, pixelToPoint);
		}, 500);
	}
	createElementNS(ns$2, tagName, props, children) {
		var result = ns$2 ? this.htmlDocument.createElementNS(ns$2, tagName) : this.htmlDocument.createElement(tagName);
		Object.assign(result, props);
		children && appendChildren(result, children);
		return result;
	}
	createElement(tagName, props, children) {
		return this.createElementNS(void 0, tagName, props, children);
	}
	createSvgElement(tagName, props, children) {
		return this.createElementNS(ns.svg, tagName, props, children);
	}
	createStyleElement(cssText) {
		return this.createElement("style", { innerHTML: cssText });
	}
	createComment(text) {
		return this.htmlDocument.createComment(text);
	}
	later(func) {
		this.postRenderTasks.push(func);
	}
};
function removeAllElements(elem) {
	elem.innerHTML = "";
}
function appendChildren(elem, children) {
	children.forEach((c) => elem.appendChild(isString(c) ? document.createTextNode(c) : c));
}
function findParent(elem, type) {
	var parent = elem.parent;
	while (parent != null && parent.type != type) parent = parent.parent;
	return parent;
}
const defaultOptions = {
	ignoreHeight: false,
	ignoreWidth: false,
	ignoreFonts: false,
	breakPages: true,
	debug: false,
	experimental: false,
	className: "docx",
	inWrapper: true,
	hideWrapperOnPrint: false,
	trimXmlDeclaration: true,
	ignoreLastRenderedPageBreak: true,
	renderHeaders: true,
	renderFooters: true,
	renderFootnotes: true,
	renderEndnotes: true,
	useBase64URL: false,
	renderChanges: false,
	renderComments: false,
	renderAltChunks: true
};
function parseAsync(data, userOptions) {
	const ops = {
		...defaultOptions,
		...userOptions
	};
	return WordDocument.load(data, new DocumentParser(ops), ops);
}
async function renderDocument(document$1, bodyContainer, styleContainer, userOptions) {
	const ops = {
		...defaultOptions,
		...userOptions
	};
	return await new HtmlRenderer(window.document).render(document$1, bodyContainer, styleContainer, ops);
}
async function renderAsync(data, bodyContainer, styleContainer, userOptions) {
	const doc = await parseAsync(data, userOptions);
	await renderDocument(doc, bodyContainer, styleContainer, userOptions);
	return doc;
}

//#endregion
//#region src/client/api-client.ts
function createDocxPolisherApi(sidebar) {
	const resolveUrl = (route) => {
		if (sidebar && typeof sidebar.hostRouteUrl === "function") return sidebar.hostRouteUrl(route);
		const clean = route.replace(/^\/+/, "");
		if (typeof window !== "undefined" && window.location && /^https?:$/i.test(window.location.protocol)) return new URL(clean, window.location.href).toString();
		return `/${clean}`;
	};
	const post = async (method, payload) => {
		const res = await fetch(resolveUrl(`docx-polisher/api/${method}`), {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify(payload ?? {})
		});
		const json = await res.json();
		if (!res.ok || json.ok !== true) throw new Error(json.error || `请求失败 (${res.status})`);
		return json.data;
	};
	const fileUrl = (sessionId, path, cwd, cacheBust) => {
		const qs = new URLSearchParams({
			sessionId,
			path
		});
		if (cwd) qs.set("cwd", cwd);
		if (cacheBust) qs.set("t", String(cacheBust));
		return resolveUrl(`docx-polisher/file?${qs.toString()}`);
	};
	return {
		fileUrl,
		async fetchDocxBytes(sessionId, path, cwd, cacheBust) {
			const res = await fetch(fileUrl(sessionId, path, cwd, cacheBust), { cache: "no-store" });
			if (!res.ok) {
				const text = await res.text().catch(() => "");
				throw new Error(text || `加载文档失败 (${res.status})`);
			}
			return res.arrayBuffer();
		},
		async fetchOriginalPreviewBytes(params) {
			const res = await fetch(resolveUrl("docx-polisher/preview-original"), {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(params)
			});
			if (!res.ok) {
				const text = await res.text().catch(() => "");
				throw new Error(text || `加载原文预览失败 (${res.status})`);
			}
			return res.arrayBuffer();
		},
		async fetchDraftPreviewBytes(params) {
			const res = await fetch(resolveUrl("docx-polisher/preview-drafts"), {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(params)
			});
			if (!res.ok) {
				const text = await res.text().catch(() => "");
				throw new Error(text || `渲染修订预览失败 (${res.status})`);
			}
			return res.arrayBuffer();
		},
		listTemplates: () => post("templates.list", {}),
		saveTemplate: (template, setActive = true) => post("templates.save", {
			template,
			setActive
		}),
		resetTemplate: (id) => post("templates.reset", { id }),
		deleteTemplate: async (id) => {
			await post("templates.delete", { id });
		},
		setActiveTemplate: async (id) => {
			return (await post("templates.setActive", { id })).activeTemplateId;
		},
		extractTemplateFromDocx: (sessionId, path, name, cwd) => post("templates.extractFromDocx", {
			sessionId,
			path,
			name,
			cwd
		}),
		inspectDoc: (sessionId, path, templateId, cwd) => post("doc.inspect", {
			sessionId,
			path,
			templateId,
			cwd
		}),
		applyChanges: (req) => post("doc.apply", req),
		optimizeSelection: (req) => post("doc.optimizeSelection", req),
		optimizeDocument: (params) => post("doc.optimizeDocument", params)
	};
}

//#endregion
//#region src/client/SelectionPopover.tsx
const MODE_LABELS = {
	polish: "AI 润色",
	rewrite: "深度重写",
	expand: "丰富扩写",
	verify: "核实查验",
	proofread: "错别字校稿",
	typo: "错字语法核查",
	custom: "自定义优化"
};
function clampCardPos(left, top, cardW = 460, cardH = 440) {
	const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
	const vh = typeof window !== "undefined" ? window.innerHeight : 800;
	const maxLeft = Math.max(12, vw - Math.min(cardW, vw - 24) - 12);
	const maxTop = Math.max(12, vh - Math.min(cardH, vh - 32) - 16);
	return {
		left: Math.max(12, Math.min(left, maxLeft)),
		top: Math.max(12, Math.min(top, maxTop))
	};
}
function SelectionPopover(props) {
	const { api, sessionId, cwd, activePath, templateId, selection, onClose, onStageDraft, onApplied } = props;
	const [customInput, setCustomInput] = (0, react.useState)("");
	const [loadingMode, setLoadingMode] = (0, react.useState)(null);
	const [result, setResult] = (0, react.useState)(null);
	const [error, setError] = (0, react.useState)(null);
	const [applying, setApplying] = (0, react.useState)(false);
	const [cardPos, setCardPos] = (0, react.useState)(() => {
		const vh = typeof window !== "undefined" ? window.innerHeight : 800;
		const preferBelow = selection.rect.bottom + 12;
		const estimatedHeight = 420;
		const initialTop = preferBelow + estimatedHeight > vh - 16 ? Math.max(16, selection.rect.top - estimatedHeight - 12) : preferBelow;
		return clampCardPos(selection.rect.left, initialTop, 460, estimatedHeight);
	});
	const cardRef = (0, react.useRef)(null);
	const dragStateRef = (0, react.useRef)(null);
	(0, react.useEffect)(() => {
		const onMove = (e) => {
			const drag = dragStateRef.current;
			if (!drag) return;
			const rect = cardRef.current?.getBoundingClientRect();
			const w = rect?.width ?? 460;
			const h = rect?.height ?? 420;
			setCardPos(clampCardPos(drag.originLeft + (e.clientX - drag.startX), drag.originTop + (e.clientY - drag.startY), w, h));
		};
		const onUp = () => {
			dragStateRef.current = null;
		};
		window.addEventListener("mousemove", onMove);
		window.addEventListener("mouseup", onUp);
		return () => {
			window.removeEventListener("mousemove", onMove);
			window.removeEventListener("mouseup", onUp);
		};
	}, []);
	(0, react.useEffect)(() => {
		if (!cardRef.current) return;
		const rect = cardRef.current.getBoundingClientRect();
		setCardPos((prev) => clampCardPos(prev.left, prev.top, rect.width, rect.height));
	}, [
		result,
		error,
		loadingMode
	]);
	const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
	const barLeft = Math.max(12, Math.min(selection.rect.left, vw - 620));
	const barTop = Math.max(10, selection.rect.top > 56 ? selection.rect.top - 46 : selection.rect.bottom + 8);
	const handleHeaderMouseDown = (e) => {
		if (e.target.closest("button")) return;
		e.preventDefault();
		dragStateRef.current = {
			startX: e.clientX,
			startY: e.clientY,
			originLeft: cardPos.left,
			originTop: cardPos.top
		};
	};
	const runAi = async (mode) => {
		setLoadingMode(mode);
		setError(null);
		try {
			setResult(await api.optimizeSelection({
				sessionId,
				cwd,
				path: activePath,
				templateId,
				mode,
				selectedText: selection.selectedText,
				paragraphIndex: selection.paragraphIndex,
				contextBefore: selection.contextBefore,
				contextAfter: selection.contextAfter,
				customInstruction: mode === "custom" || mode === "rewrite" || mode === "expand" ? customInput.trim() || void 0 : void 0
			}));
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setLoadingMode(null);
		}
	};
	const handleStageToCompare = () => {
		if (!result) return;
		onStageDraft({
			id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
			paragraphIndex: result.paragraphIndex,
			targetSpan: result.matchedSpan,
			originalText: result.originalParagraph,
			suggestedText: result.suggestedText,
			mode: result.mode,
			reason: `[${MODE_LABELS[result.mode]}] ${result.reason}`,
			findings: result.findings,
			commentOnly: result.mode === "verify" && result.suggestedText === result.matchedSpan
		});
		onClose();
	};
	const handleWriteBack = async (action) => {
		if (!result) return;
		setApplying(true);
		setError(null);
		try {
			const commentBody = [`[${MODE_LABELS[result.mode]}] ${result.reason}`, ...result.findings.length > 0 ? result.findings.map((f, i) => `${i + 1}. ${f}`) : []].join("\n");
			const res = await api.applyChanges({
				sessionId,
				cwd,
				sourcePath: activePath,
				templateId,
				applyFormatFixes: false,
				outputMode: action === "replace" ? "clean" : "track-changes",
				suggestions: [{
					paragraphIndex: result.paragraphIndex,
					targetSpan: result.matchedSpan,
					originalText: result.originalParagraph,
					suggestedText: result.suggestedText,
					reason: commentBody,
					action
				}]
			});
			const actionLabel = action === "track-changes" ? "已写入 Word 修订与批注" : action === "comment-only" ? "已添加 Word 批注" : "已替换选区内容";
			onApplied(res.outputPath, `${actionLabel}（第 ${result.paragraphIndex + 1} 段）`);
			onClose();
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setApplying(false);
		}
	};
	const handleCopy = async () => {
		if (!result) return;
		try {
			await navigator.clipboard.writeText(result.suggestedText);
		} catch {}
	};
	const content = /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		onMouseDown: (e) => e.stopPropagation(),
		onMouseUp: (e) => e.stopPropagation(),
		onClick: (e) => e.stopPropagation(),
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: "dp-popover-bar",
			style: {
				top: `${barTop}px`,
				left: `${barLeft}px`
			},
			children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					className: `dp-btn ${loadingMode === "polish" || result?.mode === "polish" ? "dp-btn-primary" : ""}`,
					disabled: loadingMode !== null,
					onClick: () => void runAi("polish"),
					children: loadingMode === "polish" ? "润色中…" : "✨ 润色"
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					className: `dp-btn ${loadingMode === "rewrite" || result?.mode === "rewrite" ? "dp-btn-primary" : ""}`,
					disabled: loadingMode !== null,
					onClick: () => void runAi("rewrite"),
					children: loadingMode === "rewrite" ? "重写中…" : "🔄 重写"
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					className: `dp-btn ${loadingMode === "expand" || result?.mode === "expand" ? "dp-btn-primary" : ""}`,
					disabled: loadingMode !== null,
					onClick: () => void runAi("expand"),
					children: loadingMode === "expand" ? "扩写中…" : "➕ 扩写"
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					className: `dp-btn ${loadingMode === "verify" || result?.mode === "verify" ? "dp-btn-primary" : ""}`,
					disabled: loadingMode !== null,
					onClick: () => void runAi("verify"),
					children: loadingMode === "verify" ? "核实中…" : "🔍 核实"
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					className: `dp-btn ${loadingMode === "proofread" || result?.mode === "proofread" ? "dp-btn-primary" : ""}`,
					disabled: loadingMode !== null,
					onClick: () => void runAi("proofread"),
					children: loadingMode === "proofread" ? "校稿中…" : "📝 校稿"
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
					className: "dp-input",
					style: {
						width: 150,
						padding: "3px 7px"
					},
					placeholder: "可选方向 / 自定义回车…",
					value: customInput,
					onChange: (e) => setCustomInput(e.target.value),
					onKeyDown: (e) => {
						if (e.key === "Enter" && customInput.trim()) runAi("custom");
						else if (e.key === "Escape") onClose();
					}
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					className: "dp-btn",
					title: "关闭",
					onClick: onClose,
					children: "✕"
				})
			]
		}), (result || error || loadingMode) && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			ref: cardRef,
			className: "dp-popover-card",
			style: {
				top: `${cardPos.top}px`,
				left: `${cardPos.left}px`
			},
			children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-popover-header",
					onMouseDown: handleHeaderMouseDown,
					title: "按住拖动弹窗位置",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						style: {
							display: "flex",
							alignItems: "center",
							gap: 6,
							fontWeight: 600,
							fontSize: 13
						},
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								style: {
									opacity: .45,
									fontSize: 14,
									letterSpacing: -1
								},
								children: "⋮⋮"
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: loadingMode ? `正在执行 ${MODE_LABELS[loadingMode]}…` : result ? `${MODE_LABELS[result.mode]} · 第 ${result.paragraphIndex + 1} 段` : "审校提示" }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								style: {
									fontSize: 11,
									fontWeight: 400,
									color: "#64748b"
								},
								children: "（可拖动）"
							})
						]
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						className: "dp-btn",
						style: { padding: "2px 7px" },
						onClick: onClose,
						children: "✕"
					})]
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-popover-body",
					onWheel: (e) => e.stopPropagation(),
					children: [
						error && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							style: {
								color: "#b91c1c",
								background: "#fee2e2",
								padding: "8px 10px",
								borderRadius: 7,
								fontSize: 12
							},
							children: error
						}),
						loadingMode && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							style: {
								fontSize: 12,
								color: "#475569",
								padding: "12px 4px",
								lineHeight: 1.6
							},
							children: [
								"正在结合当前文档规范与上下文分析划选内容：「",
								selection.selectedText.slice(0, 64),
								selection.selectedText.length > 64 ? "…" : "",
								"」"
							]
						}),
						result && !loadingMode && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "dp-diff-box",
								children: diffChars(result.matchedSpan, result.suggestedText).map((part, idx) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: part.removed ? "dp-diff-del" : part.added ? "dp-diff-ins" : void 0,
									children: part.value
								}, idx))
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								style: {
									fontSize: 12,
									color: "#334155",
									background: "#f1f5f9",
									padding: "8px 10px",
									borderRadius: 7,
									lineHeight: 1.55
								},
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: "说明：" }), result.reason]
							}),
							result.findings.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								style: {
									fontSize: 12,
									color: "#7c2d12",
									background: "#fff7ed",
									border: "1px solid #fed7aa",
									padding: "8px 10px",
									borderRadius: 7,
									lineHeight: 1.55
								},
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: "核查 / 校稿要点：" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
									style: {
										margin: "4px 0 0 16px",
										padding: 0
									},
									children: result.findings.map((f, i) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("li", { children: f }, i))
								})]
							})
						] })
					]
				}),
				result && !loadingMode && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-popover-footer",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: "dp-btn dp-btn-primary",
							disabled: applying,
							onClick: handleStageToCompare,
							children: "加入拟修订对比"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: "dp-btn",
							disabled: applying,
							onClick: () => void handleWriteBack("track-changes"),
							children: applying ? "写入中…" : "立即写入修订+批注"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: "dp-btn",
							disabled: applying,
							onClick: () => void handleWriteBack("comment-only"),
							children: "仅加批注"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: "dp-btn",
							disabled: applying,
							onClick: () => void handleWriteBack("replace"),
							children: "直接替换"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: "dp-btn",
							onClick: () => void handleCopy(),
							children: "复制"
						})
					]
				})
			]
		})]
	});
	return typeof document !== "undefined" ? (0, react_dom.createPortal)(content, document.body) : content;
}

//#endregion
//#region src/client/styles.ts
const STYLE_ID = "docx-polisher-styles";
const CSS_TEXT = `
.dp-root {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  overflow: hidden;
  font-size: 13px;
  color: var(--dsh-text, #1f2937);
  background: var(--dsh-bg, transparent);
  box-sizing: border-box;
}
.dp-root * { box-sizing: border-box; }
.dp-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--dsh-border, rgba(128,128,128,0.22));
  background: var(--dsh-surface, rgba(128,128,128,0.05));
  flex-shrink: 0;
}
.dp-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.dp-seg {
  display: inline-flex;
  border: 1px solid var(--dsh-border, rgba(128,128,128,0.28));
  border-radius: 7px;
  overflow: hidden;
}
.dp-seg button {
  border: none;
  background: transparent;
  color: inherit;
  padding: 4px 10px;
  font-size: 12px;
  cursor: pointer;
}
.dp-seg button.active {
  background: #2563eb;
  color: #ffffff;
  font-weight: 500;
}
.dp-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid var(--dsh-border, rgba(128,128,128,0.3));
  background: var(--dsh-surface, rgba(128,128,128,0.06));
  color: inherit;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
}
.dp-btn:hover { opacity: 0.88; }
.dp-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.dp-btn-primary {
  background: #2563eb;
  border-color: #2563eb;
  color: #ffffff;
  font-weight: 500;
}
.dp-btn-danger {
  border-color: rgba(220, 38, 38, 0.45);
  color: #dc2626;
}
.dp-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  border: 1px solid var(--dsh-border, rgba(128,128,128,0.25));
  background: var(--dsh-surface, rgba(128,128,128,0.08));
}
.dp-badge-good { color: #15803d; background: rgba(22, 163, 74, 0.12); border-color: rgba(22, 163, 74, 0.35); }
.dp-badge-warn { color: #b45309; background: rgba(217, 119, 6, 0.12); border-color: rgba(217, 119, 6, 0.35); }
.dp-badge-err { color: #b91c1c; background: rgba(220, 38, 38, 0.12); border-color: rgba(220, 38, 38, 0.35); }
.dp-scroll {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 14px;
  position: relative;
}
.dp-card {
  border: 1px solid var(--dsh-border, rgba(128,128,128,0.24));
  border-radius: 10px;
  padding: 12px;
  background: var(--dsh-surface, rgba(128,128,128,0.04));
  margin-bottom: 12px;
}
.dp-card-title {
  font-size: 13px;
  font-weight: 600;
  margin: 0 0 8px 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.dp-input, .dp-select {
  padding: 5px 8px;
  border-radius: 6px;
  border: 1px solid var(--dsh-border, rgba(128,128,128,0.32));
  background: var(--dsh-bg, rgba(255,255,255,0.04));
  color: inherit;
  font-size: 12px;
  width: 100%;
}
.dp-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.dp-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.dp-grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.dp-field label {
  display: block;
  font-size: 11px;
  opacity: 0.75;
  margin-bottom: 4px;
}
.dp-template-card {
  text-align: left;
  padding: 10px;
  border-radius: 9px;
  border: 1px solid var(--dsh-border, rgba(128,128,128,0.28));
  background: var(--dsh-surface, rgba(128,128,128,0.04));
  color: inherit;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.dp-template-card.active {
  border-color: #2563eb;
  box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2);
}
.dp-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}
.dp-table th, .dp-table td {
  padding: 6px 6px;
  border-bottom: 1px solid var(--dsh-border, rgba(128,128,128,0.2));
  text-align: left;
}
.dp-preview-canvas {
  background: #e5e7eb;
  border-radius: 8px;
  padding: 16px;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  user-select: text;
  -webkit-user-select: text;
}
.dp-preview-canvas .docx-wrapper {
  background: transparent !important;
  padding: 0 !important;
  user-select: text !important;
  -webkit-user-select: text !important;
}
.dp-preview-canvas .docx-wrapper * {
  user-select: text !important;
  -webkit-user-select: text !important;
}
.dp-preview-canvas .docx-wrapper section.docx {
  box-shadow: 0 2px 14px rgba(15, 23, 42, 0.14) !important;
  margin-bottom: 16px !important;
}
.dp-preview-canvas .docx-wrapper del {
  color: #b91c1c !important;
  background: rgba(254, 226, 226, 0.85) !important;
  text-decoration: line-through !important;
  text-decoration-color: #dc2626 !important;
}
.dp-preview-canvas .docx-wrapper ins {
  color: #1d4ed8 !important;
  background: rgba(219, 234, 254, 0.85) !important;
  text-decoration: underline !important;
  text-decoration-color: #2563eb !important;
}
.dp-docx-stage {
  width: 100%;
  overflow-x: auto;
  display: flex;
  justify-content: center;
}
.dp-rev-workspace {
  flex: 1;
  min-height: 0;
  display: flex;
  width: 100%;
  overflow: hidden;
  position: relative;
}
.dp-rev-main-scroll {
  flex: 1;
  min-width: 0;
  min-height: 0;
  height: 100%;
  overflow: auto;
  padding: 14px;
  position: relative;
}
.dp-rev-margin-pane {
  width: 332px;
  flex-shrink: 0;
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-left: 1px solid var(--dsh-border, rgba(128,128,128,0.22));
  background: var(--dsh-surface, #f8fafc);
}
.dp-rev-margin-head {
  flex-shrink: 0;
  padding: 10px 12px;
  border-bottom: 1px solid var(--dsh-border, rgba(128,128,128,0.2));
  background: var(--dsh-bg, #ffffff);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dp-rev-margin-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dp-rev-shell {
  display: flex;
  gap: 14px;
  width: 100%;
  align-items: flex-start;
}
.dp-rev-main {
  flex: 1;
  min-width: 0;
}
.dp-rev-margin {
  width: 310px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
@media (max-width: 860px) {
  .dp-rev-workspace { flex-direction: column; }
  .dp-rev-margin-pane {
    width: 100%;
    height: 42%;
    border-left: none;
    border-top: 1px solid var(--dsh-border, rgba(128,128,128,0.22));
  }
  .dp-rev-shell { flex-direction: column; }
  .dp-rev-margin { width: 100%; }
}
.dp-preview-canvas .docx-wrapper p.dp-linked-para {
  cursor: pointer;
  border-radius: 3px;
  transition: background-color 140ms ease, box-shadow 140ms ease;
}
.dp-preview-canvas .docx-wrapper p.dp-linked-para:hover {
  background-color: rgba(37, 99, 235, 0.06);
}
.dp-preview-canvas .docx-wrapper p.dp-linked-para-active {
  background-color: rgba(37, 99, 235, 0.09);
  box-shadow: -3px 0 0 0 #2563eb;
}
.dp-word-paper {
  width: 100%;
  background: #ffffff;
  color: #111827;
  border-radius: 6px;
  padding: 32px 38px;
  box-shadow: 0 2px 14px rgba(15, 23, 42, 0.12);
  user-select: text;
}
.dp-rev-para {
  position: relative;
  padding: 6px 10px 6px 14px;
  margin: 4px 0;
  border-radius: 4px;
  line-height: 1.85;
  border-left: 3px solid transparent;
}
.dp-rev-para.has-change {
  border-left-color: #dc2626;
  background: rgba(254, 242, 242, 0.45);
}
.dp-rev-para.has-draft {
  border-left-color: #2563eb;
  background: rgba(239, 246, 255, 0.55);
}
.dp-w-del {
  color: #b91c1c;
  background: #fee2e2;
  text-decoration: line-through;
  text-decoration-color: #dc2626;
  padding: 0 2px;
  border-radius: 2px;
}
.dp-w-ins {
  color: #1d4ed8;
  background: #dbeafe;
  text-decoration: underline;
  text-decoration-color: #2563eb;
  padding: 0 2px;
  border-radius: 2px;
}
.dp-w-ins-saved {
  color: #15803d;
  background: #dcfce7;
  text-decoration: underline;
  text-decoration-color: #16a34a;
  padding: 0 2px;
  border-radius: 2px;
}
.dp-split-grid {
  width: 100%;
  background: #ffffff;
  color: #111827;
  border-radius: 6px;
  box-shadow: 0 2px 14px rgba(15, 23, 42, 0.12);
  overflow: hidden;
  user-select: text;
}
.dp-split-head {
  display: grid;
  grid-template-columns: 1fr 1fr;
  background: #f1f5f9;
  border-bottom: 1px solid #cbd5e1;
  font-size: 12px;
  font-weight: 600;
  color: #334155;
}
.dp-split-head > div { padding: 8px 14px; }
.dp-split-head > div:first-child { border-right: 1px solid #cbd5e1; }
.dp-split-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  border-bottom: 1px solid #e2e8f0;
}
.dp-split-row.changed { background: #f8fafc; }
.dp-split-cell {
  padding: 10px 14px;
  line-height: 1.75;
  font-size: 13.5px;
  word-break: break-word;
}
.dp-split-cell:first-child { border-right: 1px solid #e2e8f0; }
.dp-margin-card {
  background: #ffffff;
  color: #111827;
  border: 1px solid #cbd5e1;
  border-left: 3px solid #2563eb;
  border-radius: 8px;
  padding: 9px 10px;
  font-size: 12px;
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.06);
  transition: border-color 150ms ease, box-shadow 150ms ease, background-color 150ms ease;
}
.dp-margin-card:hover {
  border-color: #93c5fd;
}
.dp-margin-card.is-active {
  border-color: #2563eb;
  border-left-width: 4px;
  background: #eff6ff;
  box-shadow: 0 3px 12px rgba(37, 99, 235, 0.16);
}
.dp-margin-card.saved-comment {
  border-left-color: #d97706;
  background: #fffbeb;
}
.dp-margin-card.saved-comment.is-active {
  border-color: #d97706;
  background: #fef3c7;
  box-shadow: 0 3px 12px rgba(217, 119, 6, 0.16);
}
.dp-btn-xs {
  padding: 2px 7px;
  font-size: 11px;
  border-radius: 5px;
}
.dp-sync-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  border: 1px solid var(--dsh-border, rgba(128,128,128,0.3));
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.dp-sync-pill.active {
  background: rgba(37, 99, 235, 0.12);
  border-color: rgba(37, 99, 235, 0.45);
  color: #1d4ed8;
  font-weight: 500;
}
.dp-structured-page {
  width: 100%;
  max-width: 780px;
  background: #ffffff;
  color: #111827;
  border-radius: 6px;
  padding: 36px 44px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}
.dp-para {
  position: relative;
  padding: 5px 8px;
  margin: 2px 0;
  border-radius: 5px;
  line-height: 1.75;
  border-left: 3px solid transparent;
}
.dp-para:hover { background: rgba(37, 99, 235, 0.04); }
.dp-para-error { border-left-color: #dc2626; background: rgba(220, 38, 38, 0.04); }
.dp-para-warning { border-left-color: #d97706; background: rgba(217, 119, 6, 0.04); }
.dp-para-meta {
  font-size: 10px;
  color: #6b7280;
  user-select: none;
  margin-bottom: 2px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.dp-comment-pill {
  font-size: 11px;
  background: #fef3c7;
  color: #92400e;
  border: 1px solid #fcd34d;
  border-radius: 5px;
  padding: 3px 7px;
  margin-top: 4px;
  user-select: none;
}
.dp-popover-bar {
  position: fixed;
  z-index: 2147483000;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px 7px;
  border-radius: 10px;
  background: #ffffff;
  color: #111827;
  border: 1px solid rgba(15, 23, 42, 0.18);
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.24);
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: 12px;
}
.dp-popover-card {
  position: fixed;
  z-index: 2147483001;
  width: min(460px, calc(100vw - 24px));
  max-height: min(520px, calc(100vh - 32px));
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
  background: #ffffff;
  color: #111827;
  border: 1px solid rgba(15, 23, 42, 0.2);
  box-shadow: 0 18px 44px rgba(15, 23, 42, 0.3);
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: 13px;
}
.dp-popover-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 12px;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
  cursor: move;
  user-select: none;
}
.dp-popover-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dp-popover-footer {
  flex-shrink: 0;
  padding: 9px 12px;
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.dp-dual-word {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
  width: 100%;
  height: 100%;
  min-height: 0;
}
@media (max-width: 960px) {
  .dp-dual-word { grid-template-columns: 1fr; }
}
.dp-dual-pane {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  border: 1px solid var(--dsh-border, rgba(128,128,128,0.28));
  border-radius: 8px;
  background: #e5e7eb;
  overflow: hidden;
}
.dp-dual-head {
  flex-shrink: 0;
  padding: 7px 12px;
  font-size: 12px;
  font-weight: 600;
  color: #1e293b;
  background: #f1f5f9;
  border-bottom: 1px solid #cbd5e1;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.dp-dual-scroll {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 12px;
  user-select: text;
}
@keyframes dpFlashPulse {
  0% { background: rgba(250, 204, 21, 0.55); box-shadow: 0 0 0 3px rgba(234, 179, 8, 0.6); }
  70% { background: rgba(250, 204, 21, 0.25); box-shadow: 0 0 0 2px rgba(234, 179, 8, 0.35); }
  100% { background: transparent; box-shadow: none; }
}
.dp-flash-target {
  animation: dpFlashPulse 2.2s ease-out;
  border-radius: 4px;
}
.dp-diff-box {
  padding: 8px 10px;
  border-radius: 8px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-size: 13px;
  line-height: 1.65;
  white-space: pre-wrap;
  word-break: break-word;
}
.dp-diff-del {
  background: #fee2e2;
  color: #991b1b;
  text-decoration: line-through;
  padding: 0 2px;
  border-radius: 3px;
}
.dp-diff-ins {
  background: #dcfce7;
  color: #166534;
  padding: 0 2px;
  border-radius: 3px;
}
.dp-status-banner {
  padding: 7px 12px;
  font-size: 12px;
  border-bottom: 1px solid var(--dsh-border, rgba(128,128,128,0.22));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
`;
function ensurePolisherStyles() {
	if (typeof document === "undefined") return;
	if (document.getElementById(STYLE_ID)) return;
	const style = document.createElement("style");
	style.id = STYLE_ID;
	style.textContent = CSS_TEXT;
	document.head.appendChild(style);
}

//#endregion
//#region src/client/DocxReviewer.tsx
const WORKBENCH_TAB_ID = "docx-polisher:workbench";
const DOCX_RENDER_BASE_OPTS = {
	inWrapper: true,
	ignoreWidth: false,
	ignoreHeight: false,
	ignoreFonts: false,
	breakPages: true,
	renderHeaders: true,
	renderFooters: true,
	renderFootnotes: true,
	renderEndnotes: true,
	renderComments: false,
	useBase64URL: true
};
function normalizeMatchText(s) {
	return s.replace(/\s+/g, "");
}
function getDomParaNormText(el, excludeTag) {
	let out = "";
	const walk = (node) => {
		if (node.nodeType === 3) {
			out += node.textContent ?? "";
			return;
		}
		if (node.nodeType === 1) {
			const tag = node.tagName;
			if (excludeTag && tag === excludeTag) return;
			for (let c = node.firstChild; c != null; c = c.nextSibling) walk(c);
		}
	};
	walk(el);
	return normalizeMatchText(out);
}
function flashElement(el) {
	el.classList.remove("dp-flash-target");
	el.offsetWidth;
	el.classList.add("dp-flash-target");
}
function scrollElementInContainer(container, target, topOffsetRatio = .22, minOffset = 14, maxOffset = 130) {
	if (!container || !target) return;
	const cRect = container.getBoundingClientRect();
	const tRect = target.getBoundingClientRect();
	const desiredTop = Math.min(maxOffset, Math.max(minOffset, cRect.height * topOffsetRatio));
	const delta = tRect.top - cRect.top - desiredTop;
	container.scrollTo({
		top: Math.max(0, container.scrollTop + delta),
		behavior: "smooth"
	});
}
/**
* Align rendered docx-preview <p> elements inside section.docx > article with
* document.xml body paragraphIndex values, gracefully handling paragraphs split
* across page breaks (<w:lastRenderedPageBreak/>) and duplicate lead-in prefixes.
*/
function buildParagraphDomMap(container, paragraphs, drafts) {
	const map = /* @__PURE__ */ new Map();
	if (!container || paragraphs.length === 0) return map;
	let domParas = Array.from(container.querySelectorAll("section.docx > article > p"));
	if (domParas.length === 0) domParas = Array.from(container.querySelectorAll("p"));
	for (const el of domParas) {
		delete el.dataset.dpParaIndex;
		el.classList.remove("dp-linked-para", "dp-linked-para-active");
	}
	const domItems = domParas.map((el) => ({
		el,
		orig: getDomParaNormText(el, "INS"),
		rev: getDomParaNormText(el, "DEL")
	}));
	const draftByPara = /* @__PURE__ */ new Map();
	for (const d of drafts) if (!d.commentOnly && !draftByPara.has(d.paragraphIndex)) draftByPara.set(d.paragraphIndex, d);
	const expectedFor = (p) => {
		const candidates = /* @__PURE__ */ new Set();
		const push = (v) => {
			if (!v) return;
			const n = normalizeMatchText(v);
			if (n) candidates.add(n);
		};
		push(p.originalText);
		push(p.revisedText);
		push(p.text);
		const draft = draftByPara.get(p.index);
		if (draft) {
			push(draft.originalText);
			push(draft.suggestedText);
			if (draft.targetSpan && p.text.includes(draft.targetSpan)) push(p.text.replace(draft.targetSpan, draft.suggestedText));
		}
		return Array.from(candidates);
	};
	const matchScore = (item, expected) => {
		for (const exp of expected) if (item.orig === exp || item.rev === exp) return 3;
		for (const exp of expected) if (item.orig.length >= 4 && exp.startsWith(item.orig) || item.rev.length >= 4 && exp.startsWith(item.rev)) return 2;
		for (const exp of expected) if (item.orig.length >= 8 && exp.includes(item.orig) || item.rev.length >= 8 && exp.includes(item.rev) || exp.length >= 8 && (item.orig.includes(exp) || item.rev.includes(exp))) return 1;
		return 0;
	};
	let domCursor = 0;
	for (let i = 0; i < paragraphs.length; i++) {
		const p = paragraphs[i];
		const expected = expectedFor(p);
		if (expected.length === 0) {
			if (domCursor < domItems.length && domItems[domCursor].orig === "" && domItems[domCursor].rev === "") {
				domItems[domCursor].el.dataset.dpParaIndex = String(p.index);
				map.set(p.index, domItems[domCursor].el);
				domCursor++;
			}
			continue;
		}
		let foundIdx = -1;
		const windowEnd = Math.min(domItems.length, domCursor + 18);
		for (let j = domCursor; j < windowEnd; j++) {
			const score = matchScore(domItems[j], expected);
			if (score >= 2) {
				foundIdx = j;
				break;
			}
			if (score === 1 && foundIdx < 0) foundIdx = j;
		}
		if (foundIdx < 0) {
			for (let j = windowEnd; j < domItems.length; j++) if (matchScore(domItems[j], expected) >= 2) {
				foundIdx = j;
				break;
			}
		}
		if (foundIdx >= 0) {
			const matched = domItems[foundIdx];
			matched.el.dataset.dpParaIndex = String(p.index);
			map.set(p.index, matched.el);
			domCursor = foundIdx + 1;
			const maxExpLen = Math.max(...expected.map((s) => s.length));
			const nextExpected = i + 1 < paragraphs.length ? expectedFor(paragraphs[i + 1]) : [];
			let coveredLen = Math.max(matched.orig.length, matched.rev.length);
			while (domCursor < domItems.length && coveredLen < maxExpLen) {
				const nextItem = domItems[domCursor];
				if (!nextItem.orig && !nextItem.rev) break;
				if (nextExpected.length > 0 && matchScore(nextItem, nextExpected) >= 2) break;
				if (!expected.some((exp) => nextItem.orig.length >= 2 && exp.includes(nextItem.orig) || nextItem.rev.length >= 2 && exp.includes(nextItem.rev))) break;
				nextItem.el.dataset.dpParaIndex = String(p.index);
				coveredLen += Math.max(nextItem.orig.length, nextItem.rev.length);
				domCursor++;
			}
		}
	}
	return map;
}
function scrollHighlightParagraphInDocx(container, excerpt, scrollContainer) {
	if (!container || !excerpt) return;
	const needle = normalizeMatchText(excerpt).slice(0, 18);
	if (!needle) return;
	const candidates = container.querySelectorAll("p, td, li");
	for (const el of Array.from(candidates)) if (normalizeMatchText(el.textContent ?? "").includes(needle)) {
		const htmlEl = el;
		if (scrollContainer) scrollElementInContainer(scrollContainer, htmlEl, .24, 24, 140);
		else htmlEl.scrollIntoView({
			behavior: "smooth",
			block: "center"
		});
		flashElement(htmlEl);
		return;
	}
}
function DocxReviewer(props) {
	const { sidebar, scope, path } = props;
	const api = (0, react.useMemo)(() => createDocxPolisherApi(sidebar), [sidebar]);
	const [viewMode, setViewMode] = (0, react.useState)("word");
	const [showChanges, setShowChanges] = (0, react.useState)(true);
	const [showMargin, setShowMargin] = (0, react.useState)(true);
	const [activePath, setActivePath] = (0, react.useState)(path);
	const [optimizedPath, setOptimizedPath] = (0, react.useState)(null);
	const [zoom, setZoom] = (0, react.useState)(85);
	const [dualZoom, setDualZoom] = (0, react.useState)(65);
	const [cacheBust, setCacheBust] = (0, react.useState)(1);
	const [report, setReport] = (0, react.useState)(null);
	const [loading, setLoading] = (0, react.useState)(true);
	const [aiBusy, setAiBusy] = (0, react.useState)(false);
	const [applyingDrafts, setApplyingDrafts] = (0, react.useState)(false);
	const [error, setError] = (0, react.useState)(null);
	const [toast, setToast] = (0, react.useState)(null);
	const [selection, setSelection] = (0, react.useState)(null);
	const [drafts, setDrafts] = (0, react.useState)([]);
	const [syncMargin, setSyncMargin] = (0, react.useState)(true);
	const [activeParaIndex, setActiveParaIndex] = (0, react.useState)(null);
	const [activeCardKey, setActiveCardKey] = (0, react.useState)(null);
	const [expandedDiffIds, setExpandedDiffIds] = (0, react.useState)(() => /* @__PURE__ */ new Set());
	const [renderTick, setRenderTick] = (0, react.useState)(0);
	const singleHostRef = (0, react.useRef)(null);
	const mainScrollRef = (0, react.useRef)(null);
	const marginScrollRef = (0, react.useRef)(null);
	const leftOrigHostRef = (0, react.useRef)(null);
	const rightRevHostRef = (0, react.useRef)(null);
	const leftScrollRef = (0, react.useRef)(null);
	const rightScrollRef = (0, react.useRef)(null);
	const syncingScrollRef = (0, react.useRef)(null);
	const paraDomMapRef = (0, react.useRef)(/* @__PURE__ */ new Map());
	const cardDomMapRef = (0, react.useRef)(/* @__PURE__ */ new Map());
	const scrollSpyRafRef = (0, react.useRef)(null);
	const suppressLeftSyncUntilRef = (0, react.useRef)(0);
	const manualMarginModeRef = (0, react.useRef)(false);
	const activeCardKeyRef = (0, react.useRef)(null);
	activeCardKeyRef.current = activeCardKey;
	const reportRef = (0, react.useRef)(report);
	reportRef.current = report;
	const draftsRef = (0, react.useRef)(drafts);
	draftsRef.current = drafts;
	(0, react.useEffect)(() => {
		ensurePolisherStyles();
	}, []);
	(0, react.useEffect)(() => {
		setActivePath(path);
		setOptimizedPath(null);
		setSelection(null);
		setDrafts([]);
		setActiveParaIndex(null);
		setActiveCardKey(null);
		setExpandedDiffIds(/* @__PURE__ */ new Set());
	}, [path]);
	const loadInspect = (0, react.useCallback)(async () => {
		setLoading(true);
		setError(null);
		try {
			setReport(await api.inspectDoc(scope.sessionId, activePath, void 0, scope.cwd));
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setLoading(false);
		}
	}, [
		api,
		scope.sessionId,
		scope.cwd,
		activePath,
		cacheBust
	]);
	(0, react.useEffect)(() => {
		loadInspect();
	}, [loadInspect]);
	const buildRevisedBytes = (0, react.useCallback)(async (includeChanges) => {
		const activeDrafts = includeChanges ? drafts.filter((d) => !d.commentOnly) : [];
		if (activeDrafts.length > 0) return api.fetchDraftPreviewBytes({
			sessionId: scope.sessionId,
			cwd: scope.cwd,
			sourcePath: activePath,
			templateId: report?.templateId,
			suggestions: activeDrafts.map((d) => ({
				paragraphIndex: d.paragraphIndex,
				targetSpan: d.targetSpan,
				originalText: d.originalText,
				suggestedText: d.suggestedText,
				reason: d.reason,
				action: "track-changes"
			}))
		});
		return api.fetchDocxBytes(scope.sessionId, activePath, scope.cwd, cacheBust);
	}, [
		api,
		drafts,
		scope.sessionId,
		scope.cwd,
		activePath,
		report?.templateId,
		cacheBust
	]);
	(0, react.useEffect)(() => {
		if (viewMode !== "word" && viewMode !== "annotate") return;
		let cancelled = false;
		const renderSingle = async () => {
			try {
				const bytes = await buildRevisedBytes(showChanges);
				if (cancelled || !singleHostRef.current) return;
				singleHostRef.current.innerHTML = "";
				await renderAsync(bytes, singleHostRef.current, void 0, {
					...DOCX_RENDER_BASE_OPTS,
					renderChanges: showChanges
				});
				if (cancelled || !singleHostRef.current) return;
				paraDomMapRef.current = buildParagraphDomMap(singleHostRef.current, reportRef.current?.paragraphs ?? [], draftsRef.current);
				setRenderTick((t) => t + 1);
			} catch (err) {
				if (!cancelled) setError(err instanceof Error ? err.message : String(err));
			}
		};
		renderSingle();
		return () => {
			cancelled = true;
		};
	}, [
		viewMode,
		showChanges,
		buildRevisedBytes
	]);
	(0, react.useEffect)(() => {
		if (viewMode !== "word" && viewMode !== "annotate" || !singleHostRef.current || !report) return;
		if (singleHostRef.current.childElementCount === 0) return;
		paraDomMapRef.current = buildParagraphDomMap(singleHostRef.current, report.paragraphs, drafts);
		setRenderTick((t) => t + 1);
	}, [
		viewMode,
		report,
		drafts
	]);
	(0, react.useEffect)(() => {
		if (viewMode !== "side-by-side") return;
		let cancelled = false;
		const renderDual = async () => {
			try {
				const [origBytes, revBytes] = await Promise.all([api.fetchOriginalPreviewBytes({
					sessionId: scope.sessionId,
					cwd: scope.cwd,
					sourcePath: activePath
				}), buildRevisedBytes(true)]);
				if (cancelled) return;
				if (leftOrigHostRef.current) {
					leftOrigHostRef.current.innerHTML = "";
					await renderAsync(origBytes, leftOrigHostRef.current, void 0, {
						...DOCX_RENDER_BASE_OPTS,
						renderChanges: false
					});
				}
				if (rightRevHostRef.current) {
					rightRevHostRef.current.innerHTML = "";
					await renderAsync(revBytes, rightRevHostRef.current, void 0, {
						...DOCX_RENDER_BASE_OPTS,
						renderChanges: true
					});
				}
			} catch (err) {
				if (!cancelled) setError(err instanceof Error ? err.message : String(err));
			}
		};
		renderDual();
		return () => {
			cancelled = true;
		};
	}, [
		viewMode,
		api,
		scope.sessionId,
		scope.cwd,
		activePath,
		buildRevisedBytes
	]);
	const handleSyncedScroll = (source) => {
		if (syncingScrollRef.current && syncingScrollRef.current !== source) return;
		const from = source === "left" ? leftScrollRef.current : rightScrollRef.current;
		const to = source === "left" ? rightScrollRef.current : leftScrollRef.current;
		if (!from || !to) return;
		const maxFrom = from.scrollHeight - from.clientHeight;
		const maxTo = to.scrollHeight - to.clientHeight;
		if (maxFrom <= 0 || maxTo <= 0) return;
		syncingScrollRef.current = source;
		to.scrollTop = from.scrollTop / maxFrom * maxTo;
		window.requestAnimationFrame(() => {
			syncingScrollRef.current = null;
		});
	};
	const openWorkbench = (subTab) => {
		if (!sidebar) {
			setError("未检测到 BetterSidebar 服务，请确认已启用 dsh-better-sidebar 插件");
			return;
		}
		sidebar.openTab({
			type: WORKBENCH_TAB_ID,
			title: "Word 规范与润色",
			path: activePath,
			meta: {
				path: activePath,
				subTab
			}
		}, scope);
	};
	const handleRunFullAiDrafts = async (mode = "polish") => {
		if (!report) return;
		setAiBusy(true);
		setError(null);
		try {
			const res = await api.optimizeDocument({
				sessionId: scope.sessionId,
				cwd: scope.cwd,
				path: activePath,
				templateId: report.templateId,
				mode
			});
			const nextDrafts = res.suggestions.map((s) => ({
				id: s.id,
				paragraphIndex: s.paragraphIndex,
				targetSpan: s.targetSpan,
				originalText: s.originalText,
				suggestedText: s.suggestedText,
				mode: s.mode,
				reason: s.reason,
				findings: s.findings ?? [],
				commentOnly: s.commentOnly
			}));
			setDrafts(nextDrafts);
			manualMarginModeRef.current = false;
			setShowChanges(true);
			setShowMargin(true);
			const statInfo = res.analyzedParagraphs ? `已全篇分析全部 ${res.analyzedParagraphs} 段（共 ${res.batchCount ?? 1} 批），` : "";
			setToast(nextDrafts.length > 0 ? `${statInfo}生成 ${nextDrafts.length} 条拟修订意见，已直接叠加到 Word 原版面中显示` : `${statInfo}当前文档表述已很规范`);
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setAiBusy(false);
		}
	};
	const handleOneClickFormatFix = async () => {
		if (!report) return;
		setApplyingDrafts(true);
		setError(null);
		try {
			const res = await api.applyChanges({
				sessionId: scope.sessionId,
				cwd: scope.cwd,
				sourcePath: activePath,
				templateId: report.templateId,
				applyFormatFixes: true,
				outputMode: "track-changes",
				addFormatComments: true
			});
			setOptimizedPath(res.outputPath);
			setActivePath(res.outputPath);
			setReport(res.inspectAfter);
			setCacheBust((c) => c + 1);
			setToast(`已按「${report.templateName}」修复 ${res.formatFixesApplied} 项格式（评分 ${res.inspectAfter.score}/100）`);
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setApplyingDrafts(false);
		}
	};
	const applyDraftList = async (items, mode, alsoFormat = false) => {
		if (!report || items.length === 0 && !alsoFormat) return;
		setApplyingDrafts(true);
		setError(null);
		try {
			const res = await api.applyChanges({
				sessionId: scope.sessionId,
				cwd: scope.cwd,
				sourcePath: activePath,
				templateId: report.templateId,
				applyFormatFixes: alsoFormat,
				outputMode: mode === "replace" ? "clean" : "track-changes",
				suggestions: items.map((d) => ({
					paragraphIndex: d.paragraphIndex,
					targetSpan: d.targetSpan,
					originalText: d.originalText,
					suggestedText: d.suggestedText,
					reason: [d.reason, ...d.findings].filter(Boolean).join("\n"),
					action: d.commentOnly ? "comment-only" : mode
				}))
			});
			const appliedIds = new Set(items.map((d) => d.id));
			setDrafts((prev) => prev.filter((d) => !appliedIds.has(d.id)));
			setOptimizedPath(res.outputPath);
			setActivePath(res.outputPath);
			setReport(res.inspectAfter);
			setCacheBust((c) => c + 1);
			setToast(`已写入 ${res.contentEditsApplied} 处修订、${res.commentsAdded} 条批注` + (res.formatFixesApplied > 0 ? `，并修复 ${res.formatFixesApplied} 项格式` : ""));
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setApplyingDrafts(false);
		}
	};
	const handleMouseUp = () => {
		window.setTimeout(() => {
			const sel = window.getSelection();
			if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
			const text = sel.toString().trim();
			if (text.length < 2) return;
			const range = sel.getRangeAt(0);
			const rect = range.getBoundingClientRect();
			if (rect.width === 0 && rect.height === 0) return;
			const containerText = range.startContainer.textContent ?? "";
			const idxInNode = containerText.indexOf(text);
			setSelection({
				selectedText: text,
				contextBefore: idxInNode > 0 ? containerText.slice(Math.max(0, idxInNode - 24), idxInNode) : void 0,
				contextAfter: idxInNode >= 0 ? containerText.slice(idxInNode + text.length, idxInNode + text.length + 24) : void 0,
				rect: {
					top: rect.top,
					left: rect.left,
					bottom: rect.bottom,
					width: rect.width
				}
			});
		}, 10);
	};
	const score = report?.score ?? 0;
	const scoreClass = score >= 85 ? "dp-badge-good" : score >= 60 ? "dp-badge-warn" : "dp-badge-err";
	const trackedCount = (report?.paragraphs ?? []).filter((p) => p.hasTrackedChanges).length;
	const totalMarginCount = drafts.length + (report?.comments.length ?? 0);
	const diagCount = report?.diagnostics.length ?? 0;
	const sortedDrafts = (0, react.useMemo)(() => [...drafts].sort((a, b) => a.paragraphIndex - b.paragraphIndex), [drafts]);
	const sortedComments = (0, react.useMemo)(() => [...report?.comments ?? []].sort((a, b) => (a.paragraphIndex ?? 999999) - (b.paragraphIndex ?? 999999)), [report?.comments]);
	const sortedDiagnostics = (0, react.useMemo)(() => [...report?.diagnostics ?? []].sort((a, b) => (a.paragraphIndex ?? -1) - (b.paragraphIndex ?? -1)), [report?.diagnostics]);
	const marginAnchors = (0, react.useMemo)(() => {
		if (viewMode === "word") {
			const items = [];
			for (const d of sortedDrafts) items.push({
				key: `draft:${d.id}`,
				paragraphIndex: d.paragraphIndex
			});
			for (const c of sortedComments) if (c.paragraphIndex !== void 0) items.push({
				key: `comment:${c.id}`,
				paragraphIndex: c.paragraphIndex
			});
			items.sort((a, b) => a.paragraphIndex - b.paragraphIndex);
			return items;
		}
		if (viewMode === "annotate") return sortedDiagnostics.filter((d) => d.paragraphIndex !== void 0).map((d) => ({
			key: `diag:${d.id}`,
			paragraphIndex: d.paragraphIndex
		}));
		return [];
	}, [
		viewMode,
		sortedDrafts,
		sortedComments,
		sortedDiagnostics
	]);
	const registerCardRef = (0, react.useCallback)((key, el) => {
		if (el) cardDomMapRef.current.set(key, el);
		else cardDomMapRef.current.delete(key);
	}, []);
	const syncMarginToLeftViewport = (0, react.useCallback)((forceScroll = false) => {
		if (!syncMargin && !forceScroll) return;
		if (!forceScroll && manualMarginModeRef.current) return;
		if (!forceScroll && Date.now() < suppressLeftSyncUntilRef.current) return;
		const mainScroll = mainScrollRef.current;
		const marginScroll = marginScrollRef.current;
		if (!mainScroll || !marginScroll || marginAnchors.length === 0) return;
		const paraMap = paraDomMapRef.current;
		if (paraMap.size === 0) return;
		const cRect = mainScroll.getBoundingClientRect();
		const anchorY = cRect.top + Math.min(140, Math.max(48, cRect.height * .24));
		let anchorParaIdx = null;
		let bestAnchorDist = Infinity;
		let firstVisible = null;
		let lastVisible = null;
		for (const [idx, el] of paraMap.entries()) {
			const r = el.getBoundingClientRect();
			if (r.height === 0 && r.width === 0) continue;
			if (r.bottom > cRect.top + 4 && r.top < cRect.bottom - 4) {
				if (firstVisible === null || idx < firstVisible) firstVisible = idx;
				if (lastVisible === null || idx > lastVisible) lastVisible = idx;
			}
			if (r.top <= anchorY && r.bottom >= anchorY) {
				anchorParaIdx = idx;
				bestAnchorDist = 0;
			} else if (bestAnchorDist > 0) {
				const dist = Math.min(Math.abs(r.top - anchorY), Math.abs(r.bottom - anchorY));
				if (dist < bestAnchorDist) {
					bestAnchorDist = dist;
					anchorParaIdx = idx;
				}
			}
		}
		if (anchorParaIdx === null) return;
		let best = null;
		let bestDist = Infinity;
		if (firstVisible !== null && lastVisible !== null) {
			for (const a of marginAnchors) if (a.paragraphIndex >= firstVisible && a.paragraphIndex <= lastVisible) {
				const d = Math.abs(a.paragraphIndex - anchorParaIdx);
				if (d < bestDist || d === bestDist && best && a.paragraphIndex >= anchorParaIdx && best.paragraphIndex < anchorParaIdx) {
					bestDist = d;
					best = a;
				}
			}
		}
		if (!best) for (const a of marginAnchors) {
			const d = Math.abs(a.paragraphIndex - anchorParaIdx);
			if (d < bestDist) {
				bestDist = d;
				best = a;
			}
		}
		if (!best) return;
		if (best.key !== activeCardKeyRef.current || forceScroll) {
			setActiveCardKey(best.key);
			setActiveParaIndex(best.paragraphIndex);
			const cardEl = cardDomMapRef.current.get(best.key);
			if (cardEl) scrollElementInContainer(marginScroll, cardEl, .06, 10, 24);
		}
	}, [syncMargin, marginAnchors]);
	const handleMainScroll = (0, react.useCallback)(() => {
		if (scrollSpyRafRef.current !== null) return;
		scrollSpyRafRef.current = window.requestAnimationFrame(() => {
			scrollSpyRafRef.current = null;
			syncMarginToLeftViewport(false);
		});
	}, [syncMarginToLeftViewport]);
	(0, react.useEffect)(() => {
		return () => {
			if (scrollSpyRafRef.current !== null) window.cancelAnimationFrame(scrollSpyRafRef.current);
		};
	}, []);
	(0, react.useEffect)(() => {
		const host = singleHostRef.current;
		if (!host || viewMode !== "word" && viewMode !== "annotate") return;
		const linkedSet = new Set(marginAnchors.map((a) => a.paragraphIndex));
		const tagged = host.querySelectorAll("[data-dp-para-index]");
		for (const el of Array.from(tagged)) {
			const idx = Number(el.dataset.dpParaIndex);
			el.classList.toggle("dp-linked-para", linkedSet.has(idx));
			el.classList.toggle("dp-linked-para-active", activeParaIndex === idx && linkedSet.has(idx));
		}
	}, [
		renderTick,
		viewMode,
		marginAnchors,
		activeParaIndex
	]);
	(0, react.useEffect)(() => {
		if (viewMode !== "word" && viewMode !== "annotate" || !syncMargin) return;
		if (marginAnchors.length === 0) return;
		const timer = window.setTimeout(() => {
			syncMarginToLeftViewport(false);
		}, 60);
		return () => window.clearTimeout(timer);
	}, [
		renderTick,
		viewMode,
		syncMargin,
		marginAnchors,
		syncMarginToLeftViewport
	]);
	const handleCardClick = (0, react.useCallback)((cardKey, paragraphIndex, fallbackExcerpt) => {
		setActiveCardKey(cardKey);
		if (paragraphIndex !== void 0) setActiveParaIndex(paragraphIndex);
		suppressLeftSyncUntilRef.current = Date.now() + 700;
		const pEl = paragraphIndex !== void 0 ? paraDomMapRef.current.get(paragraphIndex) : void 0;
		if (pEl && mainScrollRef.current) {
			scrollElementInContainer(mainScrollRef.current, pEl, .24, 24, 140);
			flashElement(pEl);
			return;
		}
		scrollHighlightParagraphInDocx(singleHostRef.current ?? rightRevHostRef.current, fallbackExcerpt, mainScrollRef.current);
	}, []);
	const handleLeftWordClick = (0, react.useCallback)((e) => {
		const sel = window.getSelection();
		if (sel && !sel.isCollapsed && sel.toString().trim().length >= 2) return;
		const pEl = e.target?.closest("[data-dp-para-index]");
		if (!pEl) return;
		const paraIdx = Number(pEl.dataset.dpParaIndex);
		if (!Number.isFinite(paraIdx)) return;
		const match = marginAnchors.find((a) => a.paragraphIndex === paraIdx);
		if (!match) return;
		manualMarginModeRef.current = false;
		setActiveParaIndex(paraIdx);
		setActiveCardKey(match.key);
		const cardEl = cardDomMapRef.current.get(match.key);
		if (cardEl && marginScrollRef.current) {
			scrollElementInContainer(marginScrollRef.current, cardEl, .08, 10, 28);
			flashElement(cardEl);
		}
	}, [marginAnchors]);
	const toggleDiffExpand = (id) => {
		setExpandedDiffIds((prev) => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	};
	const diffableDraftIds = (0, react.useMemo)(() => sortedDrafts.filter((d) => !d.commentOnly).map((d) => d.id), [sortedDrafts]);
	const allDiffsExpanded = diffableDraftIds.length > 0 && diffableDraftIds.every((id) => expandedDiffIds.has(id));
	const toggleExpandAllDiffs = () => {
		if (allDiffsExpanded) setExpandedDiffIds(/* @__PURE__ */ new Set());
		else setExpandedDiffIds(new Set(diffableDraftIds));
	};
	const renderReviewMargin = () => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("aside", {
		className: "dp-rev-margin-pane",
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: "dp-rev-margin-head",
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				style: {
					display: "flex",
					justifyContent: "space-between",
					alignItems: "center",
					gap: 6
				},
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", {
					style: { fontSize: 13 },
					children: "审阅窗格"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-row",
					style: { gap: 4 },
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: `dp-sync-pill ${syncMargin ? "active" : ""}`,
						title: "滚动左侧正文时自动对齐并高亮对应修订卡片",
						onClick: () => {
							const next = !syncMargin;
							setSyncMargin(next);
							if (next) {
								manualMarginModeRef.current = false;
								window.setTimeout(() => syncMarginToLeftViewport(true), 0);
							}
						},
						children: syncMargin ? "🔗 跟随原文" : "跟随已暂停"
					}), diffableDraftIds.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: "dp-btn dp-btn-xs",
						onClick: toggleExpandAllDiffs,
						title: "切换所有卡片的文字对比展开/精简状态",
						children: allDiffsExpanded ? "精简" : "展开对比"
					})]
				})]
			}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				style: {
					fontSize: 11,
					color: "#475569"
				},
				children: [
					"待采纳 ",
					sortedDrafts.length,
					" · 批注 ",
					sortedComments.length,
					" · 已存修订 ",
					trackedCount,
					activeParaIndex !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
						style: {
							color: "#2563eb",
							fontWeight: 500
						},
						children: [
							" · 当前第 ",
							activeParaIndex + 1,
							" 段"
						]
					})
				]
			})]
		}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			ref: marginScrollRef,
			className: "dp-rev-margin-scroll",
			onWheel: () => {
				manualMarginModeRef.current = true;
			},
			onPointerDown: () => {
				manualMarginModeRef.current = true;
			},
			onTouchStart: () => {
				manualMarginModeRef.current = true;
			},
			children: [
				sortedDrafts.length === 0 && sortedComments.length === 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-margin-card",
					style: {
						borderLeftColor: "#94a3b8",
						color: "#475569"
					},
					children: ["暂无拟修订意见或批注。你可以：", /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("ul", {
						style: {
							margin: "6px 0 0 16px",
							padding: 0,
							lineHeight: 1.6
						},
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", { children: [
							"在左侧 Word 正文中",
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: "拖选任意字句" }),
							"，触发 AI 润色 / 核实 / 校稿；"
						] }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", { children: [
							"点击顶栏 ",
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: "✨ AI 全篇拟修订" }),
							" 对全文所有段落生成修订意见。"
						] })]
					})]
				}),
				sortedDrafts.map((d) => {
					const cardKey = `draft:${d.id}`;
					const isActive = activeCardKey === cardKey;
					const isExpanded = expandedDiffIds.has(d.id);
					return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						ref: (el) => registerCardRef(cardKey, el),
						className: `dp-margin-card ${isActive ? "is-active" : ""}`,
						style: { cursor: "pointer" },
						onClick: () => handleCardClick(cardKey, d.paragraphIndex, d.targetSpan ?? d.originalText),
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								style: {
									display: "flex",
									justifyContent: "space-between",
									alignItems: "center",
									gap: 6,
									marginBottom: 4
								},
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("strong", {
									style: { color: "#1d4ed8" },
									children: [
										"拟修订 · 第 ",
										d.paragraphIndex + 1,
										" 段"
									]
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dp-row",
									style: { gap: 4 },
									children: [!d.commentOnly && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: "dp-btn dp-btn-xs",
										onClick: (e) => {
											e.stopPropagation();
											toggleDiffExpand(d.id);
										},
										children: isExpanded ? "收起对比 ▴" : "对比 ▾"
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: "dp-badge",
										children: d.commentOnly ? "核实批注" : "待采纳"
									})]
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								style: {
									fontSize: 12,
									color: "#334155",
									marginBottom: 5,
									lineHeight: 1.48
								},
								children: d.reason
							}),
							d.findings.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
								style: {
									margin: "0 0 5px 15px",
									padding: 0,
									fontSize: 11,
									color: "#9a3412",
									lineHeight: 1.45
								},
								children: d.findings.map((f, idx) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("li", { children: f }, idx))
							}),
							!d.commentOnly && isExpanded && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "dp-diff-box",
								style: {
									fontSize: 11.5,
									marginBottom: 6,
									padding: "6px 8px"
								},
								children: diffChars(d.targetSpan ?? d.originalText, d.suggestedText).map((pt, i) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: pt.removed ? "dp-diff-del" : pt.added ? "dp-diff-ins" : void 0,
									children: pt.value
								}, i))
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dp-row",
								onClick: (e) => e.stopPropagation(),
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										className: "dp-btn dp-btn-xs dp-btn-primary",
										disabled: applyingDrafts,
										onClick: () => void applyDraftList([d], d.commentOnly ? "comment-only" : "track-changes"),
										children: "✓ 写入修订+批注"
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										className: "dp-btn dp-btn-xs",
										disabled: applyingDrafts,
										onClick: () => void applyDraftList([d], "comment-only"),
										children: "仅批注"
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										className: "dp-btn dp-btn-xs",
										disabled: applyingDrafts,
										onClick: () => setDrafts((prev) => prev.filter((x) => x.id !== d.id)),
										children: "忽略"
									})
								]
							})
						]
					}, d.id);
				}),
				sortedComments.map((c) => {
					const cardKey = `comment:${c.id}`;
					const isActive = activeCardKey === cardKey;
					const para = c.paragraphIndex !== void 0 ? report?.paragraphs[c.paragraphIndex] : void 0;
					return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						ref: (el) => registerCardRef(cardKey, el),
						className: `dp-margin-card saved-comment ${isActive ? "is-active" : ""}`,
						style: { cursor: "pointer" },
						onClick: () => handleCardClick(cardKey, c.paragraphIndex, para?.text),
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								justifyContent: "space-between",
								marginBottom: 4
							},
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("strong", { children: ["💬 ", c.author] }), c.paragraphIndex !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								style: {
									fontSize: 11,
									color: "#92400e"
								},
								children: [
									"第 ",
									c.paragraphIndex + 1,
									" 段"
								]
							})]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							style: {
								fontSize: 12,
								color: "#78350f",
								whiteSpace: "pre-wrap",
								lineHeight: 1.5
							},
							children: c.text
						})]
					}, c.id);
				})
			]
		})]
	});
	const renderDiagnosticsMargin = () => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("aside", {
		className: "dp-rev-margin-pane",
		children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
			className: "dp-rev-margin-head",
			children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					style: {
						display: "flex",
						justifyContent: "space-between",
						alignItems: "center",
						gap: 6
					},
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", {
						style: { fontSize: 13 },
						children: "规范体检标注栏"
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dp-row",
						style: { gap: 4 },
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: `dp-sync-pill ${syncMargin ? "active" : ""}`,
							onClick: () => {
								const next = !syncMargin;
								setSyncMargin(next);
								if (next) {
									manualMarginModeRef.current = false;
									window.setTimeout(() => syncMarginToLeftViewport(true), 0);
								}
							},
							children: syncMargin ? "🔗 跟随原文" : "跟随已暂停"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: `dp-badge ${scoreClass}`,
							children: [score, "/100"]
						})]
					})]
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					style: {
						fontSize: 11,
						color: "#475569"
					},
					children: [
						"模板：",
						report?.templateName,
						" · 错误 ",
						report?.summary.errorCount ?? 0,
						" · 警告 ",
						report?.summary.warningCount ?? 0
					]
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-row",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						className: "dp-btn dp-btn-xs dp-btn-primary",
						disabled: applyingDrafts || !report,
						onClick: () => void handleOneClickFormatFix(),
						children: applyingDrafts ? "修复中…" : "一键按模板修复格式"
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						className: "dp-btn dp-btn-xs",
						onClick: () => openWorkbench("settings"),
						children: "调整模板"
					})]
				})
			]
		}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
			ref: marginScrollRef,
			className: "dp-rev-margin-scroll",
			onWheel: () => {
				manualMarginModeRef.current = true;
			},
			onPointerDown: () => {
				manualMarginModeRef.current = true;
			},
			onTouchStart: () => {
				manualMarginModeRef.current = true;
			},
			children: diagCount === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dp-margin-card",
				style: {
					borderLeftColor: "#16a34a",
					color: "#15803d"
				},
				children: [
					"✓ 当前文档完全符合「",
					report?.templateName,
					"」格式规范！"
				]
			}) : sortedDiagnostics.map((d) => {
				const cardKey = `diag:${d.id}`;
				return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					ref: (el) => registerCardRef(cardKey, el),
					className: `dp-margin-card ${activeCardKey === cardKey ? "is-active" : ""}`,
					style: {
						borderLeftColor: d.severity === "error" ? "#dc2626" : d.severity === "warning" ? "#d97706" : "#64748b",
						cursor: d.paragraphIndex !== void 0 || d.excerpt ? "pointer" : "default"
					},
					onClick: () => handleCardClick(cardKey, d.paragraphIndex, d.excerpt),
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								justifyContent: "space-between",
								alignItems: "center",
								gap: 6,
								marginBottom: 4
							},
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: d.title }), d.paragraphIndex !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								style: {
									fontSize: 11,
									color: "#64748b",
									whiteSpace: "nowrap"
								},
								children: [
									"第 ",
									d.paragraphIndex + 1,
									" 段"
								]
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							style: {
								fontSize: 12,
								color: "#334155",
								lineHeight: 1.5
							},
							children: d.message
						}),
						(d.paragraphIndex !== void 0 || d.excerpt) && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							style: {
								fontSize: 11,
								color: "#2563eb",
								marginTop: 4
							},
							children: "↗ 点击定位到左侧原版 Word 段落"
						})
					]
				}, d.id);
			})
		})]
	});
	const activeZoom = viewMode === "side-by-side" ? dualZoom : zoom;
	const setActiveZoom = (delta) => {
		if (viewMode === "side-by-side") setDualZoom((z) => Math.max(40, Math.min(130, z + delta)));
		else setZoom((z) => Math.max(55, Math.min(150, z + delta)));
	};
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: "dp-root",
		onMouseDown: () => setSelection(null),
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dp-toolbar",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-row",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-seg",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									className: viewMode === "word" ? "active" : "",
									onClick: () => setViewMode("word"),
									children: "Word 原版预览"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
									className: viewMode === "side-by-side" ? "active" : "",
									onClick: () => setViewMode("side-by-side"),
									children: ["左右原文对照", trackedCount + drafts.length > 0 ? ` (${trackedCount + drafts.length})` : ""]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
									className: viewMode === "annotate" ? "active" : "",
									onClick: () => setViewMode("annotate"),
									children: ["规范标注", diagCount > 0 ? ` (${diagCount})` : ""]
								})
							]
						}),
						viewMode !== "side-by-side" && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
							className: "dp-btn",
							style: { cursor: "pointer" },
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: showChanges,
								onChange: (e) => setShowChanges(e.target.checked)
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "显示修订标记" })]
						}),
						viewMode === "word" && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							className: `dp-btn ${showMargin ? "dp-btn-primary" : ""}`,
							onClick: () => setShowMargin((v) => !v),
							children: ["审阅窗格", totalMarginCount > 0 ? ` (${totalMarginCount})` : ""]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-row",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									className: "dp-btn",
									onClick: () => setActiveZoom(-10),
									children: "−"
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
									style: {
										fontSize: 12,
										minWidth: 38,
										textAlign: "center"
									},
									children: [activeZoom, "%"]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									className: "dp-btn",
									onClick: () => setActiveZoom(10),
									children: "+"
								})
							]
						}),
						report && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: "dp-badge",
							children: ["模板：", report.templateName]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: `dp-badge ${scoreClass}`,
							children: [
								"评分 ",
								report.score,
								"/100"
							]
						})] })
					]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-row",
					children: [
						optimizedPath && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-seg",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								className: activePath === path ? "active" : "",
								onClick: () => {
									setActivePath(path);
									setCacheBust((c) => c + 1);
								},
								children: "原文件"
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								className: activePath === optimizedPath ? "active" : "",
								onClick: () => {
									setActivePath(optimizedPath);
									setCacheBust((c) => c + 1);
								},
								children: "优化副本"
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: "dp-btn dp-btn-primary",
							disabled: aiBusy || !report,
							onClick: () => void handleRunFullAiDrafts("polish"),
							children: aiBusy ? "全篇 AI 分析中…" : "✨ AI 全篇拟修订"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: "dp-btn",
							onClick: () => openWorkbench("inspect"),
							children: "规范体检"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: "dp-btn",
							onClick: () => openWorkbench("settings"),
							children: "格式设置"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: "dp-btn",
							onClick: () => setCacheBust((c) => c + 1),
							children: "刷新"
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dp-status-banner",
				style: { background: "rgba(37,99,235,0.06)" },
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [
					"💡 ",
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: "全视图 100% Word 原版渲染" }),
					"：划选任意字句弹出可拖动/可滚动 AI 审校浮窗；「左右原文对照」为双 Word 原版同步滚动对比。"
				] }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-row",
					children: [drafts.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						className: "dp-btn dp-btn-primary",
						disabled: applyingDrafts,
						onClick: () => void applyDraftList(drafts, "track-changes", false),
						children: applyingDrafts ? "写入中…" : `全部写入修订+批注 (${drafts.length})`
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						className: "dp-btn",
						disabled: applyingDrafts,
						onClick: () => void applyDraftList(drafts, "track-changes", true),
						children: "同时规范格式并写入"
					})] }), toast && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
						style: {
							color: "#15803d",
							fontWeight: 500
						},
						children: ["✓ ", toast]
					})]
				})]
			}),
			viewMode === "side-by-side" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				style: {
					flex: 1,
					minHeight: 0,
					padding: 12,
					display: "flex",
					flexDirection: "column"
				},
				onMouseUp: handleMouseUp,
				children: [error && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dp-card",
					style: {
						borderColor: "#dc2626",
						color: "#dc2626",
						flexShrink: 0
					},
					children: error
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-dual-word",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dp-dual-pane",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-dual-head",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "原版 Word（修改前原文）" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								style: {
									fontSize: 11,
									fontWeight: 400,
									color: "#64748b"
								},
								children: "同步滚动"
							})]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							ref: leftScrollRef,
							className: "dp-dual-scroll dp-preview-canvas",
							onScroll: () => handleSyncedScroll("left"),
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								ref: leftOrigHostRef,
								style: {
									transform: `scale(${dualZoom / 100})`,
									transformOrigin: "top center",
									transition: "transform 120ms ease"
								}
							})
						})]
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dp-dual-pane",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-dual-head",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "拟修订 Word（修订标记：红删 / 蓝增）" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								style: {
									fontSize: 11,
									fontWeight: 400,
									color: "#2563eb"
								},
								children: drafts.length > 0 ? `含 ${drafts.length} 条待采纳拟修订` : trackedCount > 0 ? `含 ${trackedCount} 处修订` : "同步滚动"
							})]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							ref: rightScrollRef,
							className: "dp-dual-scroll dp-preview-canvas",
							onScroll: () => handleSyncedScroll("right"),
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								ref: rightRevHostRef,
								style: {
									transform: `scale(${dualZoom / 100})`,
									transformOrigin: "top center",
									transition: "transform 120ms ease"
								}
							})
						})]
					})]
				})]
			}) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dp-rev-workspace",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						ref: mainScrollRef,
						className: "dp-rev-main-scroll",
						onScroll: handleMainScroll,
						onWheel: () => {
							manualMarginModeRef.current = false;
						},
						onPointerDown: () => {
							manualMarginModeRef.current = false;
						},
						onTouchStart: () => {
							manualMarginModeRef.current = false;
						},
						onMouseUp: handleMouseUp,
						children: [
							error && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "dp-card",
								style: {
									borderColor: "#dc2626",
									color: "#dc2626"
								},
								children: error
							}),
							loading && !report && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								style: {
									padding: 24,
									textAlign: "center",
									opacity: .7
								},
								children: "正在解析并渲染 Word 原版文档…"
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "dp-preview-canvas",
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: "dp-docx-stage",
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										ref: singleHostRef,
										onClick: handleLeftWordClick,
										style: {
											transform: `scale(${zoom / 100})`,
											transformOrigin: "top center",
											transition: "transform 120ms ease"
										}
									})
								})
							})
						]
					}),
					viewMode === "word" && showMargin && report && renderReviewMargin(),
					viewMode === "annotate" && report && renderDiagnosticsMargin()
				]
			}),
			selection && report && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(SelectionPopover, {
				api,
				sessionId: scope.sessionId,
				cwd: scope.cwd,
				activePath,
				templateId: report.templateId,
				selection,
				onClose: () => setSelection(null),
				onStageDraft: (draft) => {
					setDrafts((prev) => [...prev, draft]);
					manualMarginModeRef.current = false;
					setShowChanges(true);
					setShowMargin(true);
					setToast(`已将第 ${draft.paragraphIndex + 1} 段的拟修订意见直接叠加到 Word 原版修订预览中`);
				},
				onApplied: (outPath, msg) => {
					setOptimizedPath(outPath);
					setActivePath(outPath);
					setToast(msg);
					setCacheBust((c) => c + 1);
				}
			})
		]
	});
}

//#endregion
//#region src/client/resource-address.ts
/**
* Parses DSH right-sidebar file resource addresses (`dsh-resource://file/...`)
* without importing internal host packages so the client bundle remains pure.
*/
const FILE_ADDRESS_PREFIX = "dsh-resource://file/";
function isDriveSegment(segment) {
	return segment !== void 0 && /^[A-Za-z]:$/.test(segment);
}
function parseFileAddress(address) {
	try {
		if (!address || !address.startsWith(FILE_ADDRESS_PREFIX)) return void 0;
		const end = address.search(/[?#]/);
		const [scope, ...rest] = address.slice(20, end === -1 ? void 0 : end).split("/");
		if (scope === "session") {
			const [id, ...segments] = rest;
			if (!id || segments.length === 0) return void 0;
			const decoded = segments.map(decodeURIComponent);
			const joined = decoded.join("/");
			const normalizedPath = joined.startsWith("/") || isDriveSegment(decoded[0]) ? joined : joined;
			return {
				scope: "session",
				sessionId: decodeURIComponent(id),
				path: normalizedPath
			};
		}
		if (scope === "absolute") {
			const unc = rest[0] === "" && rest.length > 1;
			const segments = (unc ? rest.slice(1) : rest).map(decodeURIComponent);
			if (segments.length === 0 || segments[0] === "") return void 0;
			if (unc) return {
				scope: "absolute",
				path: `//${segments.join("/")}`
			};
			return {
				scope: "absolute",
				path: isDriveSegment(segments[0]) ? segments.join("/") : `/${segments.join("/")}`
			};
		}
		return;
	} catch {
		return;
	}
}
function fileAddressBasename(address) {
	const segments = (parseFileAddress(address)?.path ?? address).split(/[\\/]/).filter(Boolean);
	return segments[segments.length - 1] ?? address;
}

//#endregion
//#region src/client/FormatSettings.tsx
function FormatSettings(props) {
	const { api, sessionId, cwd, currentDocPath, templates, activeTemplateId, onTemplatesChanged, onApplyToCurrentDoc } = props;
	const [selectedId, setSelectedId] = (0, react.useState)(activeTemplateId);
	const [draft, setDraft] = (0, react.useState)(null);
	const [saving, setSaving] = (0, react.useState)(false);
	const [statusMsg, setStatusMsg] = (0, react.useState)(null);
	const [error, setError] = (0, react.useState)(null);
	(0, react.useEffect)(() => {
		const found = templates.find((t) => t.id === selectedId) ?? templates.find((t) => t.id === activeTemplateId) ?? templates[0];
		if (found) {
			setSelectedId(found.id);
			setDraft(JSON.parse(JSON.stringify(found)));
		}
	}, [
		templates,
		selectedId,
		activeTemplateId
	]);
	if (!draft) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
		style: {
			padding: 16,
			opacity: .7
		},
		children: "正在加载规范模板…"
	});
	const updateDraft = (mutator) => {
		const next = JSON.parse(JSON.stringify(draft));
		mutator(next);
		setDraft(next);
	};
	const handleSave = async (applyDoc = false) => {
		setSaving(true);
		setError(null);
		setStatusMsg(null);
		try {
			const saved = await api.saveTemplate(draft, true);
			await onTemplatesChanged(saved.id);
			setSelectedId(saved.id);
			if (applyDoc && onApplyToCurrentDoc) {
				await onApplyToCurrentDoc(saved);
				setStatusMsg(`已保存「${saved.name}」并应用到当前文档`);
			} else setStatusMsg(`已保存并激活模板「${saved.name}」`);
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setSaving(false);
		}
	};
	const handleNewCustom = () => {
		const copy = JSON.parse(JSON.stringify(draft));
		copy.id = `custom-${Date.now()}`;
		copy.name = `${draft.name}（自定义）`;
		copy.badge = "自定义";
		copy.builtin = false;
		copy.category = "custom";
		setDraft(copy);
		setStatusMsg("已创建新自定义模板草稿，调整参数后点击「保存模板」生效");
	};
	const handleExtractFromCurrent = async () => {
		if (!currentDocPath) {
			setError("请先打开一份 .docx 文档，再从该文档提取格式规范");
			return;
		}
		setSaving(true);
		setError(null);
		try {
			const extracted = await api.extractTemplateFromDocx(sessionId, currentDocPath, void 0, cwd);
			await onTemplatesChanged(extracted.id);
			setSelectedId(extracted.id);
			setStatusMsg(`已从当前文档提取规范并保存为「${extracted.name}」`);
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setSaving(false);
		}
	};
	const handleResetOrDelete = async () => {
		setSaving(true);
		setError(null);
		try {
			if (draft.builtin) {
				await api.resetTemplate(draft.id);
				await onTemplatesChanged(draft.id);
				setStatusMsg(`已将「${draft.name}」重置为内置默认参数`);
			} else {
				await api.deleteTemplate(draft.id);
				await onTemplatesChanged("gbt9704");
				setSelectedId("gbt9704");
				setStatusMsg("已删除自定义模板");
			}
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setSaving(false);
		}
	};
	const updateHeading = (idx, patch) => {
		updateDraft((t) => {
			const item = t.headings[idx];
			if (item) Object.assign(item, patch);
		});
	};
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		style: {
			display: "flex",
			flexDirection: "column",
			gap: 12
		},
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dp-card",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-card-title",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "选择规范模板" }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dp-row",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: "dp-btn",
							disabled: saving,
							onClick: handleNewCustom,
							children: "+ 新建自定义模板"
						}), currentDocPath && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: "dp-btn",
							disabled: saving,
							onClick: () => void handleExtractFromCurrent(),
							children: "从当前 .docx 提取规范"
						})]
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dp-grid-3",
					children: templates.map((t) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
						className: `dp-template-card ${t.id === draft.id ? "active" : ""}`,
						onClick: () => {
							setSelectedId(t.id);
							setStatusMsg(null);
							api.setActiveTemplate(t.id).then(() => onTemplatesChanged(t.id));
						},
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							style: {
								display: "flex",
								justifyContent: "space-between",
								alignItems: "center",
								gap: 6
							},
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", {
								style: { fontSize: 12 },
								children: t.name
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dp-badge",
								children: t.badge
							})]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							style: {
								fontSize: 11,
								opacity: .72,
								lineHeight: 1.4
							},
							children: t.description
						})]
					}, t.id))
				})]
			}),
			error && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "dp-card",
				style: {
					borderColor: "#dc2626",
					color: "#dc2626"
				},
				children: error
			}),
			statusMsg && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dp-card",
				style: {
					borderColor: "#16a34a",
					color: "#15803d"
				},
				children: ["✓ ", statusMsg]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dp-card",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dp-card-title",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "模板基本信息" })
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-grid-2",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dp-field",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: "模板名称" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							className: "dp-input",
							value: draft.name,
							onChange: (e) => updateDraft((t) => {
								t.name = e.target.value;
							})
						})]
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dp-field",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: "修订 / 批注署名作者" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							className: "dp-input",
							value: draft.output.authorName,
							onChange: (e) => updateDraft((t) => {
								t.output.authorName = e.target.value;
							})
						})]
					})]
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dp-card",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-card-title",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "1. 页面与版心设置" }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
						className: "dp-badge",
						children: [
							draft.page.paperSize,
							" · ",
							draft.page.marginTopMm,
							"/",
							draft.page.marginBottomMm,
							"/",
							draft.page.marginLeftMm,
							"/",
							draft.page.marginRightMm,
							" mm"
						]
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-grid-4",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-field",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: "纸张规格" }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
								className: "dp-select",
								value: draft.page.paperSize,
								onChange: (e) => updateDraft((t) => {
									t.page.paperSize = e.target.value;
								}),
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: "A4",
										children: "A4 (210×297mm)"
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: "B5",
										children: "B5 (176×250mm)"
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: "Letter",
										children: "Letter"
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-field",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: "上边距 / 天头 (mm)" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: "dp-input",
								type: "number",
								step: "0.5",
								value: draft.page.marginTopMm,
								onChange: (e) => updateDraft((t) => {
									t.page.marginTopMm = Number(e.target.value);
								})
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-field",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: "下边距 (mm)" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: "dp-input",
								type: "number",
								step: "0.5",
								value: draft.page.marginBottomMm,
								onChange: (e) => updateDraft((t) => {
									t.page.marginBottomMm = Number(e.target.value);
								})
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-field",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: "左边距 / 订口 (mm)" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: "dp-input",
								type: "number",
								step: "0.5",
								value: draft.page.marginLeftMm,
								onChange: (e) => updateDraft((t) => {
									t.page.marginLeftMm = Number(e.target.value);
								})
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-field",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: "右边距 (mm)" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: "dp-input",
								type: "number",
								step: "0.5",
								value: draft.page.marginRightMm,
								onChange: (e) => updateDraft((t) => {
									t.page.marginRightMm = Number(e.target.value);
								})
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-field",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: "每页行数 (网格)" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: "dp-input",
								type: "number",
								value: draft.page.gridLinesPerPage,
								onChange: (e) => updateDraft((t) => {
									t.page.gridLinesPerPage = Number(e.target.value);
								})
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-field",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: "每行字数 (网格)" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: "dp-input",
								type: "number",
								value: draft.page.gridCharsPerLine,
								onChange: (e) => updateDraft((t) => {
									t.page.gridCharsPerLine = Number(e.target.value);
								})
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-field",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: "页脚页码样式" }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
								className: "dp-select",
								value: draft.page.pageNumberStyle,
								onChange: (e) => updateDraft((t) => {
									t.page.pageNumberStyle = e.target.value;
								}),
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: "gbt",
										children: "公文一字线（宋体四号双面）"
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: "center",
										children: "底部居中数字"
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: "none",
										children: "不检查页码"
									})
								]
							})]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dp-card",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dp-card-title",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "2. 正文与段落格式" })
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-grid-3",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-field",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: "正文中文字体" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: "dp-input",
								value: draft.body.zhFont,
								onChange: (e) => updateDraft((t) => {
									t.body.zhFont = e.target.value;
								})
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-field",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: "西文与数字字体" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: "dp-input",
								value: draft.body.enFont,
								onChange: (e) => updateDraft((t) => {
									t.body.enFont = e.target.value;
								})
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-field",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: "正文字号 (pt)" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: "dp-input",
								type: "number",
								step: "0.5",
								value: draft.body.fontSizePt,
								onChange: (e) => updateDraft((t) => {
									t.body.fontSizePt = Number(e.target.value);
								})
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-field",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: "行距模式" }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
								className: "dp-select",
								value: draft.body.lineRule,
								onChange: (e) => updateDraft((t) => {
									t.body.lineRule = e.target.value;
								}),
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: "exact",
									children: "固定值 (磅)"
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: "multiple",
									children: "多倍行距"
								})]
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-field",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: draft.body.lineRule === "exact" ? "固定行距 (pt)" : "多倍行距倍数" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: "dp-input",
								type: "number",
								step: "0.5",
								value: draft.body.lineValue,
								onChange: (e) => updateDraft((t) => {
									t.body.lineValue = Number(e.target.value);
								})
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-field",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: "首行缩进 (字符)" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: "dp-input",
								type: "number",
								step: "0.5",
								value: draft.body.firstLineChars,
								onChange: (e) => updateDraft((t) => {
									t.body.firstLineChars = Number(e.target.value);
								})
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-field",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: "正文对齐方式" }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
								className: "dp-select",
								value: draft.body.align,
								onChange: (e) => updateDraft((t) => {
									t.body.align = e.target.value;
								}),
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: "both",
									children: "两端对齐"
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: "left",
									children: "左对齐"
								})]
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-field",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: "段前间距 (pt)" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: "dp-input",
								type: "number",
								step: "1",
								value: draft.body.spaceBeforePt,
								onChange: (e) => updateDraft((t) => {
									t.body.spaceBeforePt = Number(e.target.value);
								})
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-field",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("label", { children: "段后间距 (pt)" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: "dp-input",
								type: "number",
								step: "1",
								value: draft.body.spaceAfterPt,
								onChange: (e) => updateDraft((t) => {
									t.body.spaceAfterPt = Number(e.target.value);
								})
							})]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dp-card",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dp-card-title",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "3. 标题层级规范" })
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					style: { overflowX: "auto" },
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("table", {
						className: "dp-table",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("tr", { children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("th", { children: "层级" }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("th", { children: "编号示例" }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("th", { children: "字体" }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("th", { children: "字号(pt)" }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("th", { children: "加粗" }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("th", { children: "缩进(字)" }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("th", { children: "禁末标点" })
						] }) }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("tbody", { children: draft.headings.map((h, idx) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("tr", { children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("td", { children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: h.label }) }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("td", {
								style: { fontFamily: "monospace" },
								children: h.numberingHint
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("td", { children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: "dp-input",
								value: h.zhFont,
								onChange: (e) => updateHeading(idx, { zhFont: e.target.value })
							}) }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("td", {
								style: { width: 72 },
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									className: "dp-input",
									type: "number",
									step: "0.5",
									value: h.fontSizePt,
									onChange: (e) => updateHeading(idx, { fontSizePt: Number(e.target.value) })
								})
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("td", { children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: h.bold,
								onChange: (e) => updateHeading(idx, { bold: e.target.checked })
							}) }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("td", {
								style: { width: 68 },
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									className: "dp-input",
									type: "number",
									step: "0.5",
									value: h.firstLineChars,
									onChange: (e) => updateHeading(idx, { firstLineChars: Number(e.target.value) })
								})
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("td", { children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: h.forbidTrailingPunctuation,
								onChange: (e) => updateHeading(idx, { forbidTrailingPunctuation: e.target.checked })
							}) })
						] }, h.level)) })]
					})
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dp-card",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dp-card-title",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "4. 校对清洗与输出选项" })
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-grid-2",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
							className: "dp-row",
							style: { cursor: "pointer" },
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: draft.rules.fixFullWidthPunctuation,
								onChange: (e) => updateDraft((t) => {
									t.rules.fixFullWidthPunctuation = e.target.checked;
								})
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "全半角标点自动规范" })]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
							className: "dp-row",
							style: { cursor: "pointer" },
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: draft.rules.cleanManualIndentSpaces,
								onChange: (e) => updateDraft((t) => {
									t.rules.cleanManualIndentSpaces = e.target.checked;
								})
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "清理段首手工空格与制表符" })]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
							className: "dp-row",
							style: { cursor: "pointer" },
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: draft.rules.removeExcessBlankParagraphs,
								onChange: (e) => updateDraft((t) => {
									t.rules.removeExcessBlankParagraphs = e.target.checked;
								})
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "清理连续多余空行" })]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
							className: "dp-row",
							style: { cursor: "pointer" },
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: draft.rules.normalizeArabicDate,
								onChange: (e) => updateDraft((t) => {
									t.rules.normalizeArabicDate = e.target.checked;
								})
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "成文日期转标准阿拉伯数字" })]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
							className: "dp-row",
							style: { cursor: "pointer" },
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: draft.rules.autoInsertPageNumbers,
								onChange: (e) => updateDraft((t) => {
									t.rules.autoInsertPageNumbers = e.target.checked;
								})
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "缺失页码时自动插入页脚页码" })]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
							className: "dp-row",
							style: { cursor: "pointer" },
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: draft.output.addFormatComments,
								onChange: (e) => updateDraft((t) => {
									t.output.addFormatComments = e.target.checked;
								})
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "格式修正时同步写入 Word 批注" })]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dp-row",
				style: {
					justifyContent: "space-between",
					paddingBottom: 12
				},
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					className: "dp-btn dp-btn-danger",
					disabled: saving,
					onClick: () => void handleResetOrDelete(),
					children: draft.builtin ? "重置为内置默认" : "删除此模板"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-row",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						className: "dp-btn",
						disabled: saving,
						onClick: () => void handleSave(false),
						children: saving ? "保存中…" : "保存模板"
					}), currentDocPath && onApplyToCurrentDoc && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						className: "dp-btn dp-btn-primary",
						disabled: saving,
						onClick: () => void handleSave(true),
						children: "保存并应用到当前文档"
					})]
				})]
			})
		]
	});
}

//#endregion
//#region src/client/Workbench.tsx
const CATEGORY_LABELS = {
	page: "页面版心",
	title: "主标题",
	salutation: "主送机关",
	heading: "标题层级",
	body: "正文排版",
	punctuation: "标点符号",
	spacing: "空格与空行",
	date: "成文日期",
	"page-number": "页码",
	table: "表格"
};
function Workbench(props) {
	const { sidebar, scope, tab } = props;
	const api = (0, react.useRef)(createDocxPolisherApi(sidebar)).current;
	const meta = tab.meta ?? {};
	const [subTab, setSubTab] = (0, react.useState)(meta.subTab ?? "inspect");
	const [docPath, setDocPath] = (0, react.useState)(meta.path || tab.path || "");
	const [templates, setTemplates] = (0, react.useState)([]);
	const [activeTemplateId, setActiveTemplateId] = (0, react.useState)("gbt9704");
	const [report, setReport] = (0, react.useState)(null);
	const [selectedCategories, setSelectedCategories] = (0, react.useState)(() => new Set(Object.keys(CATEGORY_LABELS)));
	const [outputMode, setOutputMode] = (0, react.useState)("track-changes");
	const [addFormatComments, setAddFormatComments] = (0, react.useState)(true);
	const [aiMode, setAiMode] = (0, react.useState)("polish");
	const [aiCustomPrompt, setAiCustomPrompt] = (0, react.useState)("");
	const [suggestions, setSuggestions] = (0, react.useState)([]);
	const [aiCoverageText, setAiCoverageText] = (0, react.useState)(null);
	const [selectedSugIds, setSelectedSugIds] = (0, react.useState)(() => /* @__PURE__ */ new Set());
	const [busy, setBusy] = (0, react.useState)(false);
	const [error, setError] = (0, react.useState)(null);
	const [lastOutput, setLastOutput] = (0, react.useState)(null);
	(0, react.useEffect)(() => {
		ensurePolisherStyles();
	}, []);
	(0, react.useEffect)(() => {
		const m = tab.meta ?? {};
		if (m.path && m.path !== docPath) setDocPath(m.path);
		else if (tab.path && tab.path !== docPath) setDocPath(tab.path);
		if (m.subTab) setSubTab(m.subTab);
	}, [tab.meta, tab.path]);
	const loadTemplates = (0, react.useCallback)(async (overrideActiveId) => {
		const res = await api.listTemplates();
		setTemplates(res.templates);
		const active = overrideActiveId ?? res.activeTemplateId;
		setActiveTemplateId(active);
		const activeTpl = res.templates.find((t) => t.id === active);
		if (activeTpl) {
			setOutputMode(activeTpl.output.defaultMode);
			setAddFormatComments(activeTpl.output.addFormatComments);
		}
		return active;
	}, [api]);
	const runInspect = (0, react.useCallback)(async (targetPath, tplId) => {
		if (!targetPath.trim()) return;
		setBusy(true);
		setError(null);
		try {
			setReport(await api.inspectDoc(scope.sessionId, targetPath.trim(), tplId ?? activeTemplateId, scope.cwd));
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setBusy(false);
		}
	}, [
		api,
		scope.sessionId,
		scope.cwd,
		activeTemplateId
	]);
	(0, react.useEffect)(() => {
		loadTemplates().then((active) => {
			if (docPath) runInspect(docPath, active);
		}).catch((err) => setError(err instanceof Error ? err.message : String(err)));
	}, []);
	const handleApplyFormat = async (overrideTemplate) => {
		if (!docPath.trim()) return;
		setBusy(true);
		setError(null);
		try {
			const res = await api.applyChanges({
				sessionId: scope.sessionId,
				cwd: scope.cwd,
				sourcePath: docPath.trim(),
				templateId: overrideTemplate?.id ?? activeTemplateId,
				templateOverride: overrideTemplate,
				applyFormatFixes: true,
				fixCategories: [...selectedCategories],
				outputMode,
				addFormatComments
			});
			setLastOutput(res.outputPath);
			setReport(res.inspectAfter);
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setBusy(false);
		}
	};
	const handleRunDocumentAi = async () => {
		if (!docPath.trim()) return;
		setBusy(true);
		setError(null);
		try {
			const res = await api.optimizeDocument({
				sessionId: scope.sessionId,
				cwd: scope.cwd,
				path: docPath.trim(),
				templateId: activeTemplateId,
				mode: aiMode,
				customInstruction: aiMode === "custom" || aiMode === "rewrite" || aiMode === "expand" ? aiCustomPrompt.trim() || void 0 : void 0
			});
			setSuggestions(res.suggestions);
			setSelectedSugIds(new Set(res.suggestions.map((s) => s.id)));
			setAiCoverageText(res.analyzedParagraphs ? `已全篇分析全部 ${res.analyzedParagraphs} 段（共 ${res.batchCount ?? 1} 批）` : null);
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setBusy(false);
		}
	};
	const handleApplySuggestions = async (alsoFormat) => {
		if (!docPath.trim()) return;
		const chosen = suggestions.filter((s) => selectedSugIds.has(s.id));
		if (chosen.length === 0 && !alsoFormat) return;
		setBusy(true);
		setError(null);
		try {
			const res = await api.applyChanges({
				sessionId: scope.sessionId,
				cwd: scope.cwd,
				sourcePath: docPath.trim(),
				templateId: activeTemplateId,
				applyFormatFixes: alsoFormat,
				fixCategories: [...selectedCategories],
				outputMode,
				addFormatComments,
				suggestions: chosen.map((s) => ({
					paragraphIndex: s.paragraphIndex,
					targetSpan: s.targetSpan,
					originalText: s.originalText,
					suggestedText: s.suggestedText,
					reason: [s.reason, ...s.findings ?? []].join("\n"),
					action: s.commentOnly ? "comment-only" : outputMode === "clean" ? "replace" : "track-changes"
				}))
			});
			setLastOutput(res.outputPath);
			setReport(res.inspectAfter);
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setBusy(false);
		}
	};
	const toggleCategory = (cat) => {
		setSelectedCategories((prev) => {
			const next = new Set(prev);
			if (next.has(cat)) next.delete(cat);
			else next.add(cat);
			return next;
		});
	};
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
		className: "dp-root",
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dp-toolbar",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-seg",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: subTab === "inspect" ? "active" : "",
							onClick: () => setSubTab("inspect"),
							children: "规范体检"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: subTab === "ai" ? "active" : "",
							onClick: () => setSubTab("ai"),
							children: "AI 整篇优化"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: subTab === "settings" ? "active" : "",
							onClick: () => setSubTab("settings"),
							children: "格式规范设置"
						})
					]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dp-row",
					style: {
						flex: 1,
						minWidth: 200,
						justifyContent: "flex-end"
					},
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
							className: "dp-input",
							style: { maxWidth: 280 },
							placeholder: "输入工作区 .docx 路径或从文件树右键打开…",
							value: docPath,
							onChange: (e) => setDocPath(e.target.value),
							onKeyDown: (e) => {
								if (e.key === "Enter") runInspect(docPath);
							}
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: "dp-btn",
							disabled: busy || !docPath.trim(),
							onClick: () => void runInspect(docPath),
							children: busy ? "处理中…" : "扫描体检"
						}),
						docPath.trim() && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: "dp-btn",
							onClick: () => sidebar.openFile(scope, docPath.trim()),
							children: "打开预览"
						})
					]
				})]
			}),
			lastOutput && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dp-status-banner",
				style: {
					background: "rgba(22,163,74,0.09)",
					color: "#15803d"
				},
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: ["✓ 已生成优化文档：", /* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: lastOutput })] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					className: "dp-btn dp-btn-primary",
					onClick: () => sidebar.openFile(scope, lastOutput),
					children: "在预览窗口查看修订与批注"
				})]
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dp-scroll",
				children: [
					error && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dp-card",
						style: {
							borderColor: "#dc2626",
							color: "#dc2626"
						},
						children: error
					}),
					subTab === "settings" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(FormatSettings, {
						api,
						sessionId: scope.sessionId,
						cwd: scope.cwd,
						currentDocPath: docPath.trim() || void 0,
						templates,
						activeTemplateId,
						onTemplatesChanged: async (nextId) => {
							const active = await loadTemplates(nextId);
							if (docPath.trim()) await runInspect(docPath, active);
						},
						onApplyToCurrentDoc: async (tpl) => {
							await handleApplyFormat(tpl);
							setSubTab("inspect");
						}
					}),
					subTab === "inspect" && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dp-card",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-card-title",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "当前规范模板与输出方式" }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dp-row",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
									className: "dp-select",
									style: { width: "auto" },
									value: activeTemplateId,
									onChange: (e) => {
										const nextId = e.target.value;
										setActiveTemplateId(nextId);
										api.setActiveTemplate(nextId);
										if (docPath.trim()) runInspect(docPath, nextId);
									},
									children: templates.map((t) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
										value: t.id,
										children: t.name
									}, t.id))
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									className: "dp-btn",
									onClick: () => setSubTab("settings"),
									children: "自定义规则"
								})]
							})]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-row",
							style: {
								justifyContent: "space-between",
								marginTop: 8
							},
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dp-row",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dp-seg",
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										className: outputMode === "track-changes" ? "active" : "",
										onClick: () => setOutputMode("track-changes"),
										children: "修订模式 + 批注"
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										className: outputMode === "clean" ? "active" : "",
										onClick: () => setOutputMode("clean"),
										children: "干净定稿副本"
									})]
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: "dp-row",
									style: {
										fontSize: 12,
										cursor: "pointer"
									},
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: addFormatComments,
										onChange: (e) => setAddFormatComments(e.target.checked)
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "记录格式批注" })]
								})]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								className: "dp-btn dp-btn-primary",
								disabled: busy || !docPath.trim(),
								onClick: () => void handleApplyFormat(),
								children: "一键按模板修复并生成副本"
							})]
						})]
					}), report ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dp-card",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-row",
							style: { justifyContent: "space-between" },
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dp-row",
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: `dp-badge ${report.score >= 85 ? "dp-badge-good" : report.score >= 60 ? "dp-badge-warn" : "dp-badge-err"}`,
										style: {
											fontSize: 13,
											padding: "4px 10px"
										},
										children: [
											"合规评分：",
											report.score,
											" / 100"
										]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: "dp-badge dp-badge-err",
										children: ["错误 ", report.summary.errorCount]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: "dp-badge dp-badge-warn",
										children: ["警告 ", report.summary.warningCount]
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
										className: "dp-badge",
										children: ["段落 ", report.summary.totalParagraphs]
									})
								]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								style: {
									fontSize: 11,
									opacity: .7
								},
								children: [
									"页面：",
									report.page.widthMm ?? "?",
									"×",
									report.page.heightMm ?? "?",
									"mm · 边距 ",
									report.page.marginTopMm ?? "?",
									"/",
									report.page.marginBottomMm ?? "?",
									"/",
									report.page.marginLeftMm ?? "?",
									"/",
									report.page.marginRightMm ?? "?",
									"mm"
								]
							})]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "dp-row",
							style: { marginTop: 10 },
							children: Object.keys(CATEGORY_LABELS).map((cat) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: "dp-badge",
								style: {
									cursor: "pointer",
									gap: 4
								},
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: selectedCategories.has(cat),
									onChange: () => toggleCategory(cat)
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: CATEGORY_LABELS[cat] })]
							}, cat))
						})]
					}), report.diagnostics.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dp-card",
						style: { color: "#15803d" },
						children: "✓ 未发现格式违规项，该文档完全符合当前模板规范！"
					}) : report.diagnostics.map((d) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dp-card",
						style: { padding: 10 },
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dp-row",
								style: {
									justifyContent: "space-between",
									marginBottom: 4
								},
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dp-row",
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: `dp-badge ${d.severity === "error" ? "dp-badge-err" : d.severity === "warning" ? "dp-badge-warn" : ""}`,
											children: d.severity === "error" ? "错误" : d.severity === "warning" ? "警告" : "提示"
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: d.title }),
										d.paragraphIndex !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
											style: {
												fontSize: 11,
												opacity: .65
											},
											children: [
												"第 ",
												d.paragraphIndex + 1,
												" 段"
											]
										})
									]
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "dp-badge",
									children: CATEGORY_LABELS[d.category]
								})]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								style: {
									fontSize: 12,
									opacity: .85
								},
								children: d.message
							}),
							d.excerpt && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								style: {
									fontSize: 11,
									opacity: .65,
									marginTop: 3
								},
								children: [
									"摘录：「",
									d.excerpt,
									"…」"
								]
							})
						]
					}, d.id))] }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dp-card",
						style: { opacity: .75 },
						children: "请在上方输入 `.docx` 文件路径，或在文件树中点击任意 `.docx` 文档开始规范体检与划词 AI 审校。"
					})] }),
					subTab === "ai" && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dp-card",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "dp-card-title",
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: "整篇 AI 内容优化 / 核实 / 校稿" })
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dp-row",
								style: { marginBottom: 8 },
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: "dp-seg",
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											className: aiMode === "polish" ? "active" : "",
											onClick: () => setAiMode("polish"),
											children: "✨ 公文润色"
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											className: aiMode === "rewrite" ? "active" : "",
											onClick: () => setAiMode("rewrite"),
											children: "🔄 深度重写"
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											className: aiMode === "expand" ? "active" : "",
											onClick: () => setAiMode("expand"),
											children: "➕ 丰富扩写"
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											className: aiMode === "verify" ? "active" : "",
											onClick: () => setAiMode("verify"),
											children: "🔍 核实查验"
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											className: aiMode === "proofread" ? "active" : "",
											onClick: () => setAiMode("proofread"),
											children: "📝 错别字校稿"
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											className: aiMode === "custom" ? "active" : "",
											onClick: () => setAiMode("custom"),
											children: "💬 自定义"
										})
									]
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									className: "dp-btn dp-btn-primary",
									disabled: busy || !docPath.trim(),
									onClick: () => void handleRunDocumentAi(),
									children: busy ? "AI 分析中…" : "开始整篇分析"
								})]
							}),
							(aiMode === "custom" || aiMode === "rewrite" || aiMode === "expand") && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								className: "dp-input",
								placeholder: aiMode === "rewrite" ? "可选：输入重写方向（例如：改写成领导讲话口吻、强化问题导向）…" : aiMode === "expand" ? "可选：输入扩写重点（例如：着重补充落地举措与保障机制，约 1.5–2 倍篇幅）…" : "输入整篇优化指令（例如：精简冗余表达、统一称谓口径）…",
								value: aiCustomPrompt,
								onChange: (e) => setAiCustomPrompt(e.target.value)
							})
						]
					}), suggestions.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dp-row",
						style: {
							justifyContent: "space-between",
							marginBottom: 10
						},
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							style: { fontSize: 12 },
							children: [
								aiCoverageText ? `${aiCoverageText} · ` : "",
								"共 ",
								suggestions.length,
								" 条建议，已勾选 ",
								selectedSugIds.size,
								" 条"
							]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-row",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								className: "dp-btn",
								disabled: busy || selectedSugIds.size === 0,
								onClick: () => void handleApplySuggestions(false),
								children: "仅写入勾选的内容修订"
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								className: "dp-btn dp-btn-primary",
								disabled: busy,
								onClick: () => void handleApplySuggestions(true),
								children: "同时应用格式规范 + 内容修订"
							})]
						})]
					}), suggestions.map((s) => {
						return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: "dp-card",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: "dp-row",
								style: {
									justifyContent: "space-between",
									marginBottom: 6
								},
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
									className: "dp-row",
									style: { cursor: "pointer" },
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: selectedSugIds.has(s.id),
											onChange: () => {
												setSelectedSugIds((prev) => {
													const next = new Set(prev);
													if (next.has(s.id)) next.delete(s.id);
													else next.add(s.id);
													return next;
												});
											}
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("strong", { children: [
											"第 ",
											s.paragraphIndex + 1,
											" 段"
										] }),
										s.commentOnly && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: "dp-badge dp-badge-warn",
											children: "仅批注"
										})
									]
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									style: {
										fontSize: 11,
										opacity: .7
									},
									children: s.reason
								})]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "dp-diff-box",
								children: diffChars(s.originalText, s.suggestedText).map((part, idx) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: part.removed ? "dp-diff-del" : part.added ? "dp-diff-ins" : void 0,
									children: part.value
								}, idx))
							})]
						}, s.id);
					})] })] })
				]
			})
		]
	});
}

//#endregion
//#region src/client/index.tsx
const inject = [];
const NATIVE_DOCX_TAB_ID = "docx-polisher:docx";
const NATIVE_DOCX_TAB_KIND = "docx-polisher";
function DocxPolisherIcon({ size = 14 }) {
	return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
		width: size,
		height: size,
		viewBox: "0 0 16 16",
		fill: "none",
		"aria-hidden": "true",
		children: [
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("rect", {
				x: "2.2",
				y: "1.6",
				width: "11.6",
				height: "12.8",
				rx: "1.8",
				stroke: "currentColor",
				strokeWidth: "1.3"
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
				d: "M4.8 5.2h6.4M4.8 8h6.4M4.8 10.8h4",
				stroke: "currentColor",
				strokeWidth: "1.2",
				strokeLinecap: "round"
			}),
			/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
				cx: "11.8",
				cy: "11.2",
				r: "2.2",
				fill: "#2563eb"
			})
		]
	});
}
function isDocxPath(path) {
	return path.toLowerCase().endsWith(".docx");
}
function NativeDocxTabBody(props) {
	const { tab } = props.useTabInfo();
	const parsed = parseFileAddress(tab.contentId);
	if (!parsed || !isDocxPath(parsed.path)) return null;
	const sidebar = props.ctx.get("betterSidebar");
	return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DocxReviewer, {
		sidebar,
		scope: { sessionId: parsed.scope === "session" ? parsed.sessionId : sidebar?.getSnapshot?.().sessionId ?? "" },
		path: parsed.path,
		title: fileAddressBasename(tab.contentId)
	});
}
function apply(ctx) {
	ctx.inject(["sidebarRightTabs", "slots"], (nativeCtx) => {
		const anyCtx = nativeCtx;
		const tabs = anyCtx.sidebarRightTabs ?? anyCtx.get("sidebarRightTabs");
		const slots = anyCtx.slots ?? anyCtx.get("slots");
		if (!tabs || !slots) return;
		nativeCtx.effect(() => {
			const disposeBody = slots.inject("sidebar.right.pane.tab", () => slots.register({
				name: "sidebar.right.pane.tab",
				key: NATIVE_DOCX_TAB_ID,
				inject: () => ({ ctx: nativeCtx })
			}, NativeDocxTabBody));
			const disposeType = tabs.register({
				id: NATIVE_DOCX_TAB_ID,
				kind: NATIVE_DOCX_TAB_KIND,
				patterns: ["*.docx"],
				priority: "extension",
				keepMounted: true,
				canOpen: (address) => {
					const parsed = parseFileAddress(address);
					return parsed !== void 0 && isDocxPath(parsed.path);
				},
				title: fileAddressBasename
			});
			return () => {
				disposeType();
				disposeBody();
			};
		});
	});
	ctx.inject(["betterSidebar"], (sidebarCtx) => {
		const sidebar = sidebarCtx.betterSidebar;
		if (!sidebar) return;
		sidebarCtx.effect(() => sidebar.registerFileViewer({
			id: "docx-polisher:viewer",
			title: "Word 审阅预览（支持划词 AI 与修订对比）",
			icon: (size) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DocxPolisherIcon, { size }),
			exts: ["docx"],
			priority: 10,
			fetchStrategy: "none",
			component: (props) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DocxReviewer, {
				sidebar,
				scope: props.scope,
				path: props.path,
				title: props.title
			})
		}));
		sidebarCtx.effect(() => sidebar.registerTab({
			id: WORKBENCH_TAB_ID,
			title: "Word 规范与润色",
			description: "多模板 Word 格式规范检查、自定义排版设置与 AI 内容审校",
			icon: (size) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DocxPolisherIcon, { size }),
			order: 65,
			single: true,
			component: (props) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Workbench, {
				...props,
				sidebar
			})
		}));
		sidebarCtx.effect(() => sidebar.registerFileAction({
			id: "docx-polisher:inspect-file",
			label: "文档规范体检与润色",
			icon: (size) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DocxPolisherIcon, { size }),
			row: true,
			dirs: false,
			when: (row) => !row.isDir && isDocxPath(row.path),
			run: (context) => {
				sidebar.openTab({
					type: WORKBENCH_TAB_ID,
					title: "Word 规范与润色",
					path: context.path,
					meta: {
						path: context.path,
						subTab: "inspect"
					}
				}, context.sessionId ? {
					sessionId: context.sessionId,
					cwd: context.root
				} : void 0);
			}
		}));
		sidebarCtx.effect(() => sidebar.registerTabAction({
			id: "docx-polisher:open-workbench",
			label: "文档规范",
			title: "在 Word 规范与润色工作台中体检或调整排版规则",
			icon: (size) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DocxPolisherIcon, { size }),
			when: (context) => !context.isDir && isDocxPath(context.path),
			run: (context) => {
				sidebar.openTab({
					type: WORKBENCH_TAB_ID,
					title: "Word 规范与润色",
					path: context.path,
					meta: {
						path: context.path,
						subTab: "inspect"
					}
				}, { sessionId: context.sessionId });
			}
		}));
	});
}

//#endregion
exports.apply = apply;
exports.inject = inject;

		return module.exports;
	}
});
