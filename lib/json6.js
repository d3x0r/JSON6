// GENERATED FILE -- do not edit.
// Built from src/json6.js by build/src-to-lib.js (npm run build); edits here are overwritten.
// json6.js
// JSON for Humans. See README.md for details.
//
// This file is based off of https://github.com/d3x0r/sack  ./src/netlib/html5.websocket/json6_parser.c
//
"use strict";
const version = "1.1.9";
const VALUE_UNDEFINED = -1;
const VALUE_UNSET = 0;
const VALUE_NULL = 1;
const VALUE_TRUE = 2;
const VALUE_FALSE = 3;
const VALUE_STRING = 4;
const VALUE_NUMBER = 5;
const VALUE_OBJECT = 6;
const VALUE_ARRAY = 7;
const VALUE_NEG_NAN = 8;
const VALUE_NAN = 9;
const VALUE_NEG_INFINITY = 10;
const VALUE_INFINITY = 11;
// const VALUE_DATE = 12  // unused yet
const VALUE_EMPTY = 13; // [,] makes an array with 'empty item'

const WORD_POS_RESET = 0;
const WORD_POS_TRUE_1 = 1;
const WORD_POS_TRUE_2 = 2;
const WORD_POS_TRUE_3 = 3;
const WORD_POS_FALSE_1 = 5;
const WORD_POS_FALSE_2 = 6;
const WORD_POS_FALSE_3 = 7;
const WORD_POS_FALSE_4 = 8;
const WORD_POS_NULL_1 = 9;
const WORD_POS_NULL_2 = 10;
const WORD_POS_NULL_3 = 11;
const WORD_POS_UNDEFINED_1 = 12;
const WORD_POS_UNDEFINED_2 = 13;
const WORD_POS_UNDEFINED_3 = 14;
const WORD_POS_UNDEFINED_4 = 15;
const WORD_POS_UNDEFINED_5 = 16;
const WORD_POS_UNDEFINED_6 = 17;
const WORD_POS_UNDEFINED_7 = 18;
const WORD_POS_UNDEFINED_8 = 19;
const WORD_POS_NAN_1 = 20;
const WORD_POS_NAN_2 = 21;
const WORD_POS_INFINITY_1 = 22;
const WORD_POS_INFINITY_2 = 23;
const WORD_POS_INFINITY_3 = 24;
const WORD_POS_INFINITY_4 = 25;
const WORD_POS_INFINITY_5 = 26;
const WORD_POS_INFINITY_6 = 27;
const WORD_POS_INFINITY_7 = 28;

const WORD_POS_FIELD = 29;
const WORD_POS_AFTER_FIELD = 30;
const WORD_POS_END = 31;

const CONTEXT_UNKNOWN = 0;
const CONTEXT_IN_ARRAY = 1;
// const CONTEXT_IN_OBJECT = 2
const CONTEXT_OBJECT_FIELD = 3;
const CONTEXT_OBJECT_FIELD_VALUE = 4;

// Matches an ECMAScript `IdentifierName` (the production that may appear
// unquoted as an object-literal property key in JavaScript). Used only by the
// opt-in `esStrictCompatible` mode to reject unquoted keys JavaScript would
// not accept.
const ES_IDENTIFIER_NAME = /^[$_\p{ID_Start}][$_\p{ID_Continue}]*$/u;

// Matches a NumericLiteralSeparator ('_') only where it is legal: between two
// digits. Used only by `esStrictCompatible` to recognize unquoted numeric keys
// like `1_000` as valid JS -- `Number()` itself rejects the underscore.
const NUMERIC_SEPARATOR = /(\d)_(?=\d)/g;

// Matches an ECMAScript `NumericLiteral`, the other production that may appear
// unquoted as an object-literal property key.  `esStrictCompatible` used to
// accept any key `Number()` could read, which let through three things
// JavaScript rejects outright: `{0123:1}` (a legacy octal literal), `{-1:1}`
// (`PropertyName` has no sign -- the key would have to be written `{"-1":1}`)
// and `{:1}` (`Number('')` is 0, not NaN, so an empty key looked numeric).
// The alternatives, in order: hex, octal and binary literals; a BigInt literal;
// and a decimal literal (integer part with no leading zero, optional fraction or
// a bare `.5`, optional signed exponent).  A separator appears only between
// digits, and the whole literal carries no sign.
const ES_NUMERIC_KEY = /^(?:0[xX][\da-fA-F](?:_?[\da-fA-F])*|0[oO][0-7](?:_?[0-7])*|0[bB][01](?:_?[01])*|(?:0|[1-9](?:_?\d)*)n|(?:(?:0|[1-9](?:_?\d)*)(?:\.(?:\d(?:_?\d)*)?)?|\.\d(?:_?\d)*)(?:[eE][-+]?\d(?:_?\d)*)?)$/;

// Where a NumericLiteralSeparator may NOT appear: at either end of the literal,
// doubled, or against the radix prefix, the decimal point or the exponent
// marker.  TC39 allows `_` only between two digits, and `Number()` cannot say so
// because it rejects every underscore; the parser used to drop them unexamined,
// so `1__0`, `0x_ff` and `1_` all read as numbers under `esStrictCompatible`.
const BAD_NUMERIC_SEPARATOR = /^_|_$|__|[.eExXbBoO+-]_|_[.eExXbBoO+-]/;

/**
 * @typedef {{
 *   n: number,
 *   buf: null|string
 * }} Json6Node
 */

/**
 * Options accepted by {@link JSON6.parse} and {@link JSON6.begin}. All are
 * off by default: with no options JSON6 accepts its full historical grammar.
 *
 * @typedef {object} Json6ParseOptions
 * @property {boolean} [esStrictCompatible] When `true`, reject the JSON6
 *   extensions that are not valid in ECMAScript strict mode, so accepted
 *   input can be pasted into a module or `eval`'d unchanged: legacy-octal /
 *   leading-zero numbers (`0123`); legacy octal string escapes (`"\012"`,
 *   `"\1"`..`"\9"`); literal line terminators inside `'`/`"` strings
 *   (backtick strings still allow them); backtick-quoted object keys;
 *   unquoted object keys that are neither identifiers nor numbers; and two or
 *   more consecutive unary `+`/`-` signs. Defaults to `false`.
 * @property {boolean} [forbidTemplateSubstitution] When `true`, reject an
 *   unescaped `${` inside a backtick-quoted string, so a document cannot
 *   silently turn into a template-literal substitution if later evaluated as
 *   JavaScript. Independent of `esStrictCompatible`. Defaults to `false`.
 * @property {boolean} [warnWithCommentWithoutEOL] When `true`, a `//` comment
 *   that reaches the end of the document with no terminating line break logs
 *   a console warning. The input is accepted either way. Defaults to `false`.
 * @property {boolean} [normalizeNumericKeys] When `true`, an unquoted object
 *   key that parses as a number is replaced with `String(Number(key))`, so
 *   `{1e3: true}` gets the key `"1000"` instead of the source text `"1e3"` --
 *   matching what a real JS object literal would produce. Independent of
 *   `esStrictCompatible` (does not require it). Note: `Number()` parses a
 *   leading-zero digit string like `"0123"` as decimal (123), while a real JS
 *   numeric literal `0123` is legacy octal (83) in sloppy mode; combine with
 *   `esStrictCompatible` (which forbids leading-zero numbers outright) for a
 *   guaranteed match. Defaults to `false`.
 */

/**
 * @template T
 * @typedef {object} NodeInfo
 * @property {T} node
 * @property {NodeInfo<T>|null|undefined} next
 * @property {NodeInfo<T>|null} prior
 */

/**
 * @typedef {object} Context
 * @property {0|1|3|4} context
 * @property {Record<string, unknown>|null|undefined} elements
 * @property {unknown[]|null} element_array
 * @property {string|null} name
 */

/**
 * @type {Context[]}
 */
const contexts = [];
function getContext() {
	return /** @type {Context} */ (contexts.pop()) || /** @type {Context} */ ({
		context : CONTEXT_UNKNOWN,
		elements : null,
		element_array : null,
		name : null
	});
}

/**
 * @param {Context} ctx
 */
function dropContext(ctx) {
	contexts.push( ctx );
}

/** @type {Json6Node[]} */
const buffers = [];
function getBuffer() {
	/** @type {Json6Node|undefined} */
	let buf = buffers.pop();
	if( !buf ) buf = { buf:null, n:0 };
	else buf.n = 0;
	return /** @type {Json6Node} */ (buf);
}

/**
 * @param {Json6Node} buf
 */
function dropBuffer(buf) {
	buffers.push( buf );
}

/**
 * @template T
 * @param {T|undefined} value
 * @param {string} [msg]
 * @returns {T}
 */
function ensureDefined(value, msg) {
	/* istanbul ignore next -- every call site checks buf.length before consuming a code point, so codePointAt never actually returns undefined here */
	if( value === undefined ) throw new Error( msg || "Unexpected undefined value" );
	return value;
}

const JSON6 = {};

/*
let _DEBUG_LL = true;
let _DEBUG_PARSING = true;
let _DEBUG_PARSING_STACK = true;

const log = function(type) {
	if (type === '_DEBUG_PARSING' && !_DEBUG_PARSING) {
		return;
	}
	if (type === '_DEBUG_PARSING_STACK' && !_DEBUG_PARSING_STACK) {
		return;
	}
	if (type === '_DEBUG_LL' && !_DEBUG_LL) {
		return;
	}
	console.log.apply(console, [].slice.call(arguments, 1));
};
*/

/**
 * @param {string} string
 * @returns {string}
 */
JSON6.escape = function(string) {
	let output = '';
	if( !string ) return string;
	for( let n = 0; n < string.length; n++ ) {
		const ch = string[n];
		if( ( ch == '"' ) || ( ch == '\\' ) || ( ch == '`' )|| ( ch == '\'' )) {
			output += '\\';
		}
		output += ch;
	}
	return output;
};

/**
 * @callback Json6Reviver
 * @param {string} key
 * @param {unknown} value
 * @returns {unknown}
 */

/**
 * @param {(value: unknown) => void} [cb]
 * @param {Json6Reviver|undefined} [reviver]
 * @param {Json6ParseOptions} [options]
 */
JSON6.begin = function( cb, reviver, options ) {

	const beginOptions = options;
	/** @type {boolean} */
	let esStrictCompatible = !!( beginOptions && beginOptions.esStrictCompatible );
	/** @type {boolean} */
	let forbidTemplateSubstitution = !!( beginOptions && beginOptions.forbidTemplateSubstitution );
	/** @type {boolean} */
	let warnWithCommentWithoutEOL = !!( beginOptions && beginOptions.warnWithCommentWithoutEOL );
	/** @type {boolean} */
	let normalizeNumericKeys = !!( beginOptions && beginOptions.normalizeNumericKeys );

	const val = /** @type {{ name: string|null, value_type: number, string: string, contains: unknown }} */ ({ name : null,   // name of this value (if it's contained in an object)
		value_type: VALUE_UNSET, // value from above indiciating the type of this value
		string : '',   // the string value of this value (strings and number types only)
		contains : null,
	});
	// col is incremented as each character is taken, so it starts at 0 and the first
	// character of a line reports as column 1.
	const pos = /** @type {{ line: number, col: number }} */ ({ line:1, col:0 });
	/** @type {number} */ let n = 0;
	/** @type {number} */ let word = WORD_POS_RESET,
		status = true,
		negative = false,
		/** @type {unknown} */ result = null,
		/** @type {Record<string, unknown>|null|undefined} */ elements = undefined,
		/** @type {unknown[]|null} */ element_array = [],
		/** @type {0|1|3|4} */ parse_context = CONTEXT_UNKNOWN,
		comment = 0,
		fromHex = false,
		decimal = false,
		exponent = false,
		exponent_sign = false,
		exponent_digit = false,
		/** @type {number|null} */ gatheringStringFirstChar = null,
		gatheringString = false,
		gatheringNumber = false,
		signSeen = false,  // '+' or '-' seen; no number or keyword has followed it yet
		stringEscape = false,
		cr_escaped = false,
		unicodeWide = false,
		stringUnicode = false,
		stringHex = false,
		hex_char = 0,
		hex_char_len = 0,
		completed = false,
		dollarSeen = false;

	const context_stack = /** @type {{
		first: NodeInfo<Context>|null,
		last: NodeInfo<Context>|null,
		saved: NodeInfo<Context>|null|undefined,
		push: (node: Context) => void,
		pop: () => Context
	}} */ ({
			first : null,
			last : null,
			saved : null,
			/**
			 * @param {Context} node
			 */
			push(node) {
				/** @type {NodeInfo<Context>|null|undefined} */
				let recover = this.saved;
				if( recover ) { this.saved = recover.next; recover.node = node; recover.next = null; recover.prior = this.last; }
				else { recover = /** @type {NodeInfo<Context>} */ ({ node : node, next : null, prior : this.last }); }
				if( !this.last ) this.first = recover;
				this.last = recover;
			},
			pop() {
				const resultNode = this.last;
				/* istanbul ignore next -- pop() is only ever called from parse_context states that were entered via a matching push(), so the stack can never be empty here */
				if( !resultNode ) throw new Error( "context stack underflow" );
				if( !(this.last = resultNode.prior ) ) this.first = null;
				resultNode.next = this.saved; this.saved = resultNode;
				return resultNode.node;
			}
		});

	const inQueue = /** @type {{
		save: NodeInfo<Json6Node>|null|undefined,
		first: NodeInfo<Json6Node>|null|undefined,
		last: NodeInfo<Json6Node>|null,
		saved: NodeInfo<Json6Node>|null|undefined,
		push: (node: Json6Node) => void,
		shift: () => Json6Node|null,
		unshift: (node: Json6Node) => void
	}} */ ({
			/** @type {NodeInfo<Json6Node>|null|undefined} */
			save: undefined,
			/** @type {NodeInfo<Json6Node>|null|undefined} */
			first : null,
			/** @type {NodeInfo<Json6Node>|null} */
			last : null,
			/** @type {NodeInfo<Json6Node>|null|undefined} */
			saved : null,
			/**
			 * @param {Json6Node} node
			 */
			push(node) {
				/** @type {NodeInfo<Json6Node>|null|undefined} */
				let recover = this.saved;
				if( recover ) {this.saved = recover.next; recover.node = node; recover.next = null; recover.prior = this.last; }
				else { recover = /** @type {NodeInfo<Json6Node>} */ ({ node : node, next : null, prior : this.last }); }
				if( !this.last ) this.first = recover;
				else this.last.next = recover;
				this.last = recover;
			},
			shift() {
				const resultNode = this.first;
				if( !resultNode ) return null;
				this.first = resultNode.next;
				if( !this.first ) this.last = null;
				resultNode.next = this.saved;
				this.saved = resultNode;
				// node is in saved...
				return resultNode.node;
			},
			/**
			 * @param {Json6Node} node
			 */
			unshift(node) {
				// usage in this module, recover will ALWAYS have a saved to use.
				const recover = /** @type {NodeInfo<Json6Node>} */ (this.saved);
				this.saved = recover.next; recover.node = node; recover.next = this.first; recover.prior = null;
				if( !this.first ) this.last = recover;
				this.first = recover;
			}
		});

	/**
	 * @param {string} leader
	 */
	function throwEndError( leader /* , c */ ) {
		throw new Error( `${leader} at ${n} [${pos.line}:${pos.col}]`);
	}


	return {
		finalError() {
			if( comment !== 0 ) { // most of the time everything's good.
				switch (comment) {
				case 1:
					return throwEndError( "Comment began at end of document" );
				case 2:
					if( warnWithCommentWithoutEOL )
						console.log( "Warning: '//' comment without end of line ended document" );
					break;
				case 3:
					return throwEndError( "Open comment '/*' is missing close at end of document" );
				case 4:
					return throwEndError( "Incomplete '/* *' close at end of document" );
				}
			}
			if( gatheringString ) throwEndError( "Incomplete string" );
		},
		value() {
			this.finalError();
			const r = result;
			result = undefined;
			return r;
		},
		/**
		 * @param {Json6ParseOptions} [resetOptions] Options for the next parse.
		 *   When omitted, the options passed to `begin()` (if any) stay in
		 *   effect.
		 */
		reset( resetOptions ) {
			const activeOptions = resetOptions === undefined ? beginOptions : resetOptions;
			esStrictCompatible = !!( activeOptions && activeOptions.esStrictCompatible );
			forbidTemplateSubstitution = !!( activeOptions && activeOptions.forbidTemplateSubstitution );
			warnWithCommentWithoutEOL = !!( activeOptions && activeOptions.warnWithCommentWithoutEOL );
			normalizeNumericKeys = !!( activeOptions && activeOptions.normalizeNumericKeys );
			word = WORD_POS_RESET;
			status = true;
			// A blank parser has no pending value.  This one survived, and a document with
			// no value in it -- whitespace, or just a comment -- then reports one: after
			// `parse('[1,')` threw part way through an array, `parse('// x')` returned the
			// half-built `[1]` instead of throwing.  _write() asks `val.value_type !=
			// VALUE_UNSET || result` to decide whether anything completed, so a stale
			// `result` is enough on its own.
			result = null;
			if( inQueue.last ) inQueue.last.next = inQueue.save;
			inQueue.save = inQueue.first;
			inQueue.first = inQueue.last = null;
			if( context_stack.last ) context_stack.last.next = context_stack.saved;
			context_stack.saved = inQueue.first;
			context_stack.first = context_stack.last = null;//= [];
			element_array = null;
			elements = undefined;
			parse_context = CONTEXT_UNKNOWN;
			val.value_type = VALUE_UNSET;
			val.name = null;
			val.string = '';
			pos.line = 1;
			pos.col = 0;
			negative = false;
			signSeen = false;
			comment = 0;
			completed = false;
			signSeen = false;
			dollarSeen = false;
			gatheringStringFirstChar = null;
			gatheringString = false;
			stringEscape = false;  // string stringEscape intro
			cr_escaped = false;   // carraige return escaped
			unicodeWide = false;
			stringUnicode = false;
			stringHex = false;
			hex_char = 0;
			hex_char_len = 0;
			val.contains = null;
			// The number lexer's state, which reset() used to leave behind.  A half-read
			// number survived, and the next write() flushed it ahead of the real value:
			// write('12') -- a number is not finished until something follows it -- then
			// reset(), then write('"y" ') delivered 0 and then 'y'.  The rest of the number
			// flags go with it; a parse that died inside `1.2e+` would otherwise carry the
			// decimal and exponent state into the next document.
			gatheringNumber = false;
			fromHex = false;
			decimal = false;
			exponent = false;
			exponent_sign = false;
			exponent_digit = false;
			//stringUnicode = false;  // reading \u
			//unicodeWide = false;  // reading \u{} in string
			//stringHex = false;  // reading \x in string
		},
		/**
		 * @param {unknown} [msg]
		 */
		write(msg) {
			/** @type {number} */
			let retcode;
			// write() is the push interface; values only leave it through the callback.
			// parse() drives the same parser through _write()/value() and needs no callback.
			if( !cb ) throw new Error( "Callback function must be passed to begin, or you can't get values from the stream." );
			if( msg !== undefined && typeof msg !== "string") msg = String(msg);
			if( !status ) throw new Error( "Parser is in an error state, please reset." );
			for( retcode = this._write(/** @type {string|undefined|null} */ (msg),false); retcode > 0; retcode = this._write() ) {
				this.finalError();
				if( typeof reviver === 'function' ) result = (/**
					 * @param {Record<string, unknown>} holder
					 * @param {string} key
					 * @returns {unknown}
					 */
					function walk(holder, key) {
						const value = holder[key];
						if (value && typeof value === 'object') {
							const record = /** @type {Record<string, unknown>} */ (value);
							for (const k in record) {
								if (Object.prototype.hasOwnProperty.call(record, k)) {
									const v = walk(record, k);
									if (v !== undefined) {
										record[k] = v;
									} else {
										delete record[k];
									}
								}
							}
						}
						return reviver.call(holder, key, value);
					}({'': result}, ''));
				cb( result );
				result = undefined;

				if( retcode < 2 )
					break;
			}
			if( retcode )
				this.finalError();
		},
		/**
		 * @param {string|undefined|null} [msg]
		 * @param {boolean} [complete_at_end]
		 */
		_write(msg,complete_at_end) {
			/** @type {Json6Node|null} */
			let input;
			/** @type {string} */
			let buf = "";
			/** @type {number} */
			let retval = 0;

			/**
			 * @param {string} leader
			 * @param {number} c
			 */
			function throwError( leader, c ) {
				throw new Error( `${leader} '${String.fromCodePoint( c )}' unexpected at ${n} (near '${buf.substr(n>4?(n-4):0,n>4?3:(n-1))}[${String.fromCodePoint( c )}]${buf.substr(n, 10)}') [${pos.line}:${pos.col}]`);
			}

			// Line bookkeeping for a character that has just been taken (n is past it).
			// CR, LF, LS and PS each end a line; a CR directly followed by LF counts once,
			// at the LF.  (A CR that ends one write() chunk with the LF in the next counts
			// twice; that is the one case this does not see.)  Column resets to 0 so the
			// next character lands on column 1.
			/**
			 * @param {number} cInt
			 */
			function countLine( cInt ) {
				if( cInt === 13/*'\r'*/ ) {
					if( n < buf.length && buf.charCodeAt( n ) === 10 ) return;
				}
				else if( cInt !== 10/*'\n'*/ && cInt !== 0x2028 && cInt !== 0x2029 ) return;
				pos.line++;
				pos.col = 0;
			}

			function RESET_VAL()  {
				val.value_type = VALUE_UNSET;
				val.string = '';
				signSeen = false;
			}

			// A delimiter, or the end of the document, arrived while a value was still
			// being spelled out: 'tru', 'nul', or a sign with nothing after it.  Without
			// this, '[tru]' was [] and 'tru' alone was undefined.
			/**
			 * @param {number} [cInt] the delimiter; omitted at end of document
			 */
			function checkPartialValue( cInt ) {
				if( word > WORD_POS_RESET && word < WORD_POS_FIELD ) {
					if( cInt === undefined ) throwEndError( "Incomplete keyword" );
					else throwError( "Incomplete keyword", cInt );
				}
				if( signSeen && val.value_type == VALUE_UNSET ) {
					if( cInt === undefined ) throwEndError( "Sign with no number following" );
					else throwError( "Sign with no number following", cInt );
				}
			}

			// A new value is starting; there must not already be a finished one waiting
			// for a separator.  Without this, '[1 2]' kept only the 2.
			/**
			 * @param {number} cInt
			 */
			function checkValueSeparator( cInt ) {
				if( val.value_type != VALUE_UNSET )
					throwError( "Two values with no separator between them", cInt );
			}

			// collectNumber only admits digits, a sign, one '.', one 'e' and a radix
			// prefix, so a token Number() cannot read is malformed: '1e', '.5.', '.e3', '0x'.
			// These used to come back as NaN.
			function checkNumber() {
				if( esStrictCompatible && val.string.indexOf( '_' ) >= 0 ) {
					if( BAD_NUMERIC_SEPARATOR.test( val.string ) )
						throwError( "A numeric separator may only appear between two digits when the 'esStrictCompatible' option is set", 95/*'_'*/ );
					val.string = val.string.replace( /_/g, '' );
				}
				if( Number.isNaN( Number( val.string ) ) ) {
					status = false;
					throw new Error( `Invalid number '${val.string}' at ${n} [${pos.line}:${pos.col}]` );
				}
			}

			// A leading `-` or `+` belongs to a number (or to NaN/Infinity, which are
			// numbers too).  The sign used to be collected and then quietly dropped by
			// anything else that followed it, so `-true` read as true, `-"x"` as "x",
			// and `-[1]` as [-1] -- the sign surviving long enough to land on the
			// array's first element.
			/** @param {number} cInt */
			function requireNumberForSign( cInt ) {
				if( esStrictCompatible && signSeen )
					throwError( "A sign may only appear before a number when the 'esStrictCompatible' option is set", cInt );
			}

			function arrayPush() {
				// invariant: only called while parse_context is CONTEXT_IN_ARRAY, which is only
				// entered after '[' sets element_array to a real array.
				const arr = /** @type {unknown[]} */ (element_array);
				switch( val.value_type ){
				case VALUE_NUMBER:
					arr.push( (negative?-1:1) * Number( val.string ) );
					break;
				case VALUE_STRING:
					arr.push( val.string );
					break;
				case VALUE_TRUE:
					arr.push( true );
					break;
				case VALUE_FALSE:
					arr.push( false );
					break;
				case VALUE_NEG_NAN:
					arr.push( -NaN );
					break;
				case VALUE_NAN:
					arr.push( NaN );
					break;
				case VALUE_NEG_INFINITY:
					arr.push( -Infinity );
					break;
				case VALUE_INFINITY:
					arr.push( Infinity );
					break;
				case VALUE_NULL:
					arr.push( null );
					break;
				case VALUE_UNDEFINED:
					arr.push( undefined );
					break;
				case VALUE_EMPTY:
					arr.push( undefined );
					delete arr[arr.length-1];
					break;
				case VALUE_OBJECT:
					arr.push( val.contains );
					break;
				case VALUE_ARRAY:
					arr.push( val.contains );
					break;
				}
			}
			function objectPush() {
				// invariant: only called while parse_context is CONTEXT_OBJECT_FIELD_VALUE, which is
				// only entered after '{' sets elements to a real object.
				const obj = /** @type {Record<string, unknown>} */ (elements);
				const name = /** @type {string} */ (val.name);
				/** @type {unknown} */
				let value;
				switch( val.value_type ){
				case VALUE_NUMBER:
					value = ((negative?-1:1) * Number( val.string ));
					break;
				case VALUE_STRING:
					value = ( val.string );
					break;
				case VALUE_TRUE:
					value = ( true );
					break;
				case VALUE_FALSE:
					value = ( false );
					break;
				case VALUE_NEG_NAN:
					value = ( -NaN );
					break;
				case VALUE_NAN:
					value = ( NaN );
					break;
				case VALUE_NEG_INFINITY:
					value = ( -Infinity );
					break;
				case VALUE_INFINITY:
					value = ( Infinity );
					break;
				case VALUE_NULL:
					value = ( null );
					break;
				case VALUE_UNDEFINED:
					value = ( undefined );
					break;
				case VALUE_OBJECT:
					value = val.contains;
					break;
				case VALUE_ARRAY:
					value = val.contains;
					break;
				/* istanbul ignore next -- unreachable: an object field with no value faults in the parser before objectPush() is called, so every type that gets here is listed above */
				default:
					// an unlisted value type stored nothing here before, and still doesn't
					return;
				}
				/* A literal '__proto__' key is data, not a prototype.
				 *
				 * Plain assignment is wrong for exactly one name: '__proto__' reaches the
				 * accessor inherited from Object.prototype instead of making an own
				 * property, so the field's value silently became the object's prototype --
				 * `{"__proto__":{"isAdmin":true}}` parsed to an object where Object.keys(),
				 * JSON6.stringify() and any schema check saw nothing, while `o.isAdmin`
				 * still read the document's value.  A primitive there was dropped outright,
				 * since the setter ignores a non-object.  JSON.parse() makes a plain own
				 * property of it, so this parser does too.
				 *
				 * '__proto__' is the only accessor on Object.prototype (no other name, and
				 * no symbol), so one name test covers it; a list is not needed.  Once the
				 * own property exists, ordinary assignment updates it, so the reviver
				 * walk's `record[k] = v` needs no guard.
				 */
				if( name === "__proto__" )	Object.defineProperty( obj, name, { value:value, writable:true, enumerable:true, configurable:true } );
				else obj[name] = value;
			}

			/**
			 * @param {number} start_c
			 */
			function gatherString( start_c ) {
				let retval = 0;
				// Hoisted out of the per-character loop: these are constant for
				// the whole string, so the default (non-strict) path adds no
				// work beyond one predictable branch.
				const strictQuote = esStrictCompatible && start_c !== 96/*'`'*/;
				const trackTemplate = start_c === 96/*'`'*/ && forbidTemplateSubstitution;
				while( retval == 0 && ( n < buf.length ) ) {
					let str = buf.charAt(n);
					const cInt = ensureDefined( buf.codePointAt(n++), "Unexpected end of string" );
					if( cInt >= 0x10000 ) { str += buf.charAt(n); n++; }
					//console.log( "gathering....", stringEscape, str, cInt, unicodeWide, stringHex, stringUnicode, hex_char_len );
					pos.col++;
					if( cr_escaped ) {
						// A backslash before a line ending continues the string, and CR LF is one
						// line ending, so an LF here belongs to the CR that set this.  Anything
						// else -- including the closing quote -- is ordinary input rather than an
						// escape; read as an escape, "a\<CR>bc" gave a backspace and
						// 'a\<CR>n' a newline, where JavaScript reads both as a continuation.
						cr_escaped = false;
						if( cInt === 10/*'\n'*/ ) { countLine( cInt ); continue; }
					}
					if( cInt == start_c ) {//( cInt == 34/*'"'*/ ) || ( cInt == 39/*'\''*/ ) || ( cInt == 96/*'`'*/ ) )
						if( stringEscape ) {
							if( stringHex )
								throwError( "Incomplete hexidecimal sequence", cInt );
							else if( unicodeWide )
								throwError( "Incomplete long unicode sequence", cInt );
							else if( stringUnicode )
								throwError( "Incomplete unicode sequence", cInt );

							val.string += str; // escaped start quote
							stringEscape = false;
						}
						else {
							// quote matches, not escaped, and not processing escape...
							retval = 1;
						}
					}

					else if( stringEscape ) {
						if( unicodeWide ) {
							if( cInt == 125/*'}'*/ ) {
								val.string += String.fromCodePoint( hex_char );
								unicodeWide = false;
								stringUnicode = false;
								stringEscape = false;
								continue;
							}
							hex_char *= 16;
							if( cInt >= 48/*'0'*/ && cInt <= 57/*'9'*/ )      hex_char += cInt - 0x30;
							else if( cInt >= 65/*'A'*/ && cInt <= 70/*'F'*/ ) hex_char += ( cInt - 65 ) + 10;
							else if( cInt >= 97/*'a'*/ && cInt <= 102/*'f'*/ ) hex_char += ( cInt - 97 ) + 10;
							else {
								throwError( "(escaped character, parsing hex of \\u)", cInt );
							}
							continue;
						}
						else if( stringHex || stringUnicode ) {
							if( hex_char_len === 0 && cInt === 123/*'{'*/ ) {
								unicodeWide = true;
								continue;
							}
							hex_char *= 16;
							if( cInt >= 48/*'0'*/ && cInt <= 57/*'9'*/ )      hex_char += cInt - 0x30;
							else if( cInt >= 65/*'A'*/ && cInt <= 70/*'F'*/ ) hex_char += ( cInt - 65 ) + 10;
							else if( cInt >= 97/*'a'*/ && cInt <= 102/*'f'*/ ) hex_char += ( cInt - 97 ) + 10;
							else {
								throwError( stringUnicode?"(escaped character, parsing hex of \\u)":"(escaped character, parsing hex of \\x)", cInt );
							}
							hex_char_len++;
							if( stringUnicode ) {
								if( hex_char_len == 4 ) {
									val.string += String.fromCodePoint( hex_char );
									stringUnicode = false;
									stringEscape = false;
								}
							}
							else if( hex_char_len == 2 ) {
								val.string += String.fromCodePoint( hex_char );
								stringHex = false;
								stringEscape = false;
							}
							continue;
						}
						switch( cInt ) {
						case 13/*'\r'*/:
							// \\ \r : a continuation; if \n follows it is counted there.  The
							// escape ends with the CR -- only the LF of a CR LF pair still belongs to it,
							// and the cr_escaped test at the top of the loop takes care of that one.
							cr_escaped = true;
							stringEscape = false;
							countLine( cInt );
							continue;
						case 0x2028: // LS (Line separator)
						case 0x2029: // PS (paragraph separator)
						case 10/*'\n'*/:
							countLine( cInt );
							break;
						case 116/*'t'*/:
							val.string += '\t';
							break;
						case 98/*'b'*/:
							val.string += '\b';
							break;
						case 48/*'0'*/:
							if( esStrictCompatible && buf.charCodeAt( n ) >= 48/*'0'*/ && buf.charCodeAt( n ) <= 57/*'9'*/ )
								throwError( "Legacy octal string escapes are not allowed when the 'esStrictCompatible' option is set", buf.charCodeAt( n ) );
							val.string += '\0';
							break;
						case 110/*'n'*/:
							val.string += '\n';
							break;
						case 114/*'r'*/:
							val.string += '\r';
							break;
						case 102/*'f'*/:
							val.string += '\f';
							break;
						case 118/*'v'*/:
							val.string += '\v';
							break;
						case 120/*'x'*/:
							stringHex = true;
							hex_char_len = 0;
							hex_char = 0;
							continue;
						case 117/*'u'*/:
							stringUnicode = true;
							hex_char_len = 0;
							hex_char = 0;
							continue;
						default:
							if( esStrictCompatible && cInt >= 49/*'1'*/ && cInt <= 57/*'9'*/ )
								throwError( "Legacy octal string escapes are not allowed when the 'esStrictCompatible' option is set", cInt );
							val.string += str;
							break;
						}
						//console.log( "other..." );
						stringEscape = false;
					}
					else if( cInt === 92/*'\\'*/ ) {
						stringEscape = true;
						dollarSeen = false;
					}
					else {
						// U+2028/U+2029 are legal, unescaped, inside string literals since
						// ES2019 (the JSON-superset proposal); only \n and \r are illegal.
						if( strictQuote && ( cInt === 10/*'\n'*/ || cInt === 13/*'\r'*/ ) )
							throwError( "Literal line terminators inside single- or double-quoted strings require the 'esStrictCompatible' option to be off", cInt );
						if( trackTemplate ) {
							if( dollarSeen && cInt === 123/*'{'*/ )
								throwError( "Template substitution ${ } is not allowed when the 'forbidTemplateSubstitution' option is set", cInt );
							dollarSeen = cInt === 36/*'$'*/;
						}
						countLine( cInt );
						val.string += str;
					}
				}
				return retval;
			}


			function collectNumber() {
				let _n;
				while( (_n = n) < buf.length ) {
					const str = buf.charAt(_n);
					const cInt = ensureDefined( buf.codePointAt(n++), "Unexpected end of number" );
					if( cInt >= 0x10000 ) {
						throwError( "fault while parsing number;", cInt );
					}
					//log('_DEBUG_PARSING', "in getting number:", n, cInt, String.fromCodePoint(cInt) );
					pos.col++;
					if( cInt == 95 /*_*/ ) {
						// in strict mode the separator is collected rather than dropped, so
						// checkNumber() can see where it was written; it is taken back out
						// there, before anything calls Number() on this text
						if( esStrictCompatible ) val.string += str;
						continue;
					}
					// leading zeros should be forbidden.
					if( cInt >= 48/*'0'*/ && cInt <= 57/*'9'*/ ) {
						if( esStrictCompatible && val.string === '0' )
							throwError( "Legacy octal / leading-zero numbers are not allowed when the 'esStrictCompatible' option is set", cInt );
						if( exponent ) {
							exponent_digit = true;
						}
						val.string += str;
					} else if( cInt == 45/*'-'*/ || cInt == 43/*'+'*/ ) {
						if( val.string.length == 0 || ( exponent && !exponent_sign && !exponent_digit ) ) {
							val.string += str;
							exponent_sign = true;
						} else {
							status = false;
							throwError( "fault while parsing number;", cInt );
							// break;
						}
					} else if( cInt == 46/*'.'*/ ) {
						if( !decimal && !fromHex && !exponent ) {
							val.string += str;
							decimal = true;
						} else {
							status = false;
							throwError( "fault while parsing number;", cInt );
							// break;
						}
					} else if( fromHex && ( ( ( cInt >= 95/*'a'*/ ) && ( cInt <= 102/*'f'*/ ) ) ||
					           ( ( cInt >= 65/*'A'*/ ) && ( cInt <= 70/*'F'*/ ) ) ) ) {
						val.string += str;
					} else if( cInt == 120/*'x'*/ || cInt == 98/*'b'*/ || cInt == 111/*'o'*/
					         || cInt == 88/*'X'*/ || cInt == 66/*'B'*/ || cInt == 79/*'O'*/ ) {
						// hex conversion.
						if( !fromHex && val.string == '0' ) {
							fromHex = true;
							val.string += str;
						}
						else {
							status = false;
							throwError( "fault while parsing number;", cInt );
							// break;
						}
					} else if( ( cInt == 101/*'e'*/ ) || ( cInt == 69/*'E'*/ ) ) {
						if( !exponent ) {
							val.string += str;
							exponent = true;
						} else {
							status = false;
							throwError( "fault while parsing number;", cInt );
							// break;
						}
					} else {
						if( cInt == 32/*' '*/ || cInt == 160/* &nbsp */ || cInt == 13 || cInt == 10 || cInt == 9
					        || cInt == 11/*VT*/ || cInt == 12/*FF*/ || cInt == 0x2028/*LS*/ || cInt == 0x2029/*PS*/
					        || cInt == 0xFEFF || cInt == 44/*','*/ || cInt == 125/*'}'*/ || cInt == 93/*']'*/
					        || cInt == 58/*':'*/ || cInt == 47/*'/'*/ ) {
							break;
						}
						else {
							if( complete_at_end ) {
								status = false;
								throwError( "fault while parsing number;", cInt );
							}
							break;
						}
					}
				}
				// the character that ended the number was counted here and is handed back to
				// the main loop, which counts it again.
				if( n > _n ) pos.col--;
				n = _n;

				if( (!complete_at_end) && n == buf.length ) {
					gatheringNumber = true;
				}
				else {
					gatheringNumber = false;
					checkNumber();
					val.value_type = VALUE_NUMBER;
					if( parse_context == CONTEXT_UNKNOWN ) {
						completed = true;
					}
				}
			}

			if( !status )
				return -1;
			if( msg && msg.length ) {
				input = getBuffer();
				input.buf = msg;
				inQueue.push( input );
			} else {
				if( gatheringNumber ) {
					//console.log( "Force completed.")
					gatheringNumber = false;
					checkNumber();
					val.value_type = VALUE_NUMBER;
					if( parse_context == CONTEXT_UNKNOWN ) {
						completed = true;
					} else {
						throw new Error( "context stack is not empty at flush" );
					}
					retval = 1;  // if returning buffers, then obviously there's more in this one.
				}
			}

			while( status && ( input = inQueue.shift() ) ) {
				n = input.n;
				// invariant: queued buffers are always given a string via `input.buf = msg` before being pushed.
				buf = /** @type {string} */ (input.buf);
				if( gatheringString ) {
					/* istanbul ignore next -- gatheringString and gatheringStringFirstChar are always set/cleared together; this guards state that the public API can never actually produce */
					if( gatheringStringFirstChar === null ) {
						throw new Error( "Parser string start was unset" );
					}
					const string_status = gatherString( gatheringStringFirstChar );
					if( string_status > 0 ) {
						gatheringString = false;
						val.value_type = VALUE_STRING;
						if( parse_context != CONTEXT_OBJECT_FIELD ) word = WORD_POS_END;
					}
				}
				if( gatheringNumber ) {
					collectNumber();
				}

				while( !completed && status && ( n < buf.length ) ) {
					let str = buf.charAt(n);
					const cInt = ensureDefined( buf.codePointAt(n++), "Unexpected end of input while parsing" );
					if( cInt >= 0x10000 ) { str += buf.charAt(n); n++; }
					//// log('_DEBUG_PARSING', "parsing at ", cInt, str );
					//log('_DEBUG_LL', "processing: ", cInt, str, pos, comment, parse_context, word, val );
					pos.col++;
					if( comment ) { // '/'
						countLine( cInt );
						if( comment == 1 ) {  // '/'
							if( cInt == 42/*'*'*/ ) { comment = 3; }  // '/*'
							else if( cInt != 47/*'/'*/ ) {            // '//'(NOT)
								throwError( "fault while parsing;", cInt );
							}
							else comment = 2; // '//' (valid)
						}
						else if( comment == 2 ) { // '// ...'
							if( cInt == 10/*'\n'*/
							  || cInt == 13/*'\r'*/
							  || cInt == 0x2028/*LS*/ || cInt == 0x2029/*PS*/ ) comment = 0;
						}
						else if( comment == 3 ){ // '/*... '
							if( cInt == 42/*'*'*/ ) comment = 4;
						}
						else { // if( comment == 4 ) { // '/* ... *'
							if( cInt == 47/*'/'*/ ) comment = 0;
							else if( cInt != 42/*'*'*/ ) comment = 3; // another '*' can still begin the close
						}
						continue;
					}
					switch( cInt ) {
					case 47/*'/'*/:
						comment = 1;
						break;
					case 123/*'{'*/:
						if( word == WORD_POS_FIELD || word == WORD_POS_AFTER_FIELD || ( parse_context == CONTEXT_OBJECT_FIELD && word == WORD_POS_RESET ) ) {
							throwError( "fault while parsing; getting field name unexpected ", cInt );
							// break;
						}
						checkValueSeparator( cInt );
						requireNumberForSign( cInt );
						{
							const old_context = getContext();
							//log('_DEBUG_PARSING', "Begin a new object; previously pushed into elements; but wait until trailing comma or close previously:%d", val.value_type );

							val.value_type = VALUE_OBJECT;
							const tmpobj = {};
							if( parse_context == CONTEXT_UNKNOWN )
								result = elements = tmpobj;

							old_context.context = parse_context;
							old_context.elements = elements;
							old_context.element_array = element_array;
							old_context.name = val.name;
							elements = tmpobj;
							//log('_DEBUG_PARSING_STACK',"push context (open object): ", context_stack.length );
							context_stack.push( old_context );
							RESET_VAL();
							parse_context = CONTEXT_OBJECT_FIELD;
						}
						break;

					case 91/*'['*/:
						if( parse_context == CONTEXT_OBJECT_FIELD || word == WORD_POS_FIELD || word == WORD_POS_AFTER_FIELD ) {
							throwError( "Fault while parsing; while getting field name unexpected", cInt );
							// break;
						}
						requireNumberForSign( cInt );
						if( val.value_type == VALUE_UNSET || val.value_type == VALUE_UNDEFINED )
						{
							const old_context = getContext();
							//log('_DEBUG_PARSING', "Begin a new array; previously pushed into elements; but wait until trailing comma or close previously:%d", val.value_type );

							val.value_type = VALUE_ARRAY;
							/** @type {unknown[]} */
							const tmparr = [];
							if( parse_context == CONTEXT_UNKNOWN )
								result = element_array = tmparr;
							//else if( parse_context == CONTEXT_IN_ARRAY )
							//    element_array.push( tmparr );
							else if( parse_context == CONTEXT_OBJECT_FIELD_VALUE ) {
								// invariant: CONTEXT_OBJECT_FIELD_VALUE means elements/val.name were set by ':'.
								// '__proto__' is defined rather than assigned; see objectPush()
								const holder = /** @type {Record<string, unknown>} */ (elements);
								const name = /** @type {string} */ (val.name);
								if( name === "__proto__" )	Object.defineProperty( holder, name, { value:tmparr, writable:true, enumerable:true, configurable:true } );
								else holder[name] = tmparr;
							}

							old_context.context = parse_context;
							old_context.elements = elements;
							old_context.element_array = element_array;
							old_context.name = val.name;
							element_array = tmparr;
							//log('_DEBUG_PARSING_STACK', "push context (open array): ", context_stack.length );
							context_stack.push( old_context );

							RESET_VAL();
							parse_context = CONTEXT_IN_ARRAY;
						} else {
							throwError( "Unexpected array open after previous value", cInt );
						}
						break;

					case 58/*':'*/:
						////log('_DEBUG_PARSING', "colon context:", parse_context );
						if( parse_context == CONTEXT_OBJECT_FIELD ) {
							word = WORD_POS_RESET;
							if( esStrictCompatible && val.value_type !== VALUE_STRING
								&& !ES_IDENTIFIER_NAME.test( val.string )
								&& !ES_NUMERIC_KEY.test( val.string ) )
								throwError( "Unquoted keys must be valid identifiers or numeric literals when the 'esStrictCompatible' option is set", cInt );
							if( normalizeNumericKeys && val.value_type !== VALUE_STRING && val.string !== '' ) {
								const numericKey = Number( val.string.replace( NUMERIC_SEPARATOR, '$1' ) );
								if( !Number.isNaN( numericKey ) )
									val.string = String( numericKey );
							}
							val.name = val.string;
							val.string = '';
							parse_context = CONTEXT_OBJECT_FIELD_VALUE;
							val.value_type = VALUE_UNSET;
						}
						else {
							if( parse_context == CONTEXT_IN_ARRAY )
								throwError(  "(in array, got colon out of string):parsing fault;", cInt );
							else
								throwError( "(outside any object, got colon out of string):parsing fault;", cInt );
						}
						break;
					case 125/*'}'*/:
						////log('_DEBUG_PARSING', "close bracket context:", word, parse_context );
						if( word == WORD_POS_END ) {
							// allow starting a new word
							word = WORD_POS_RESET;
						}
						checkPartialValue( cInt );
						// coming back after pushing an array or sub-object will reset the context to FIELD, so an end with a field should still push value.
						if( ( parse_context == CONTEXT_OBJECT_FIELD ) ) {
							// a field name was collected but no ':' followed it: '{a}', '{a }', '{"a"}'.
							// This used to silently produce {}.
							if( word == WORD_POS_FIELD || word == WORD_POS_AFTER_FIELD || val.value_type == VALUE_STRING )
								throwError( "Object field name with no value", cInt );
							//log('_DEBUG_PARSING', "close object; empty object %d", val.value_type );
							//RESET_VAL();
							val.value_type = VALUE_OBJECT;
							val.contains = elements;

							const old_context = context_stack.pop();
							//log('_DEBUG_PARSING_STACK',"object pop stack (close obj)", context_stack.length, old_context );
							val.name = old_context.name;
							parse_context = old_context.context; // this will restore as IN_ARRAY or OBJECT_FIELD
							elements = old_context.elements;
							element_array = old_context.element_array;
							dropContext( old_context );
							if( parse_context == CONTEXT_UNKNOWN ) {
								completed = true;
							}
						}
						else if( ( parse_context == CONTEXT_OBJECT_FIELD_VALUE ) ) {
							// first, add the last value
							//log('_DEBUG_PARSING', "close object; push item '%s' %d", val.name, val.value_type );
							if( val.value_type != VALUE_UNSET ) {
								objectPush();
							} else {
								throwError( "Fault while parsing field value, close with no value", cInt );
							}
							val.value_type = VALUE_OBJECT;
							val.contains = elements;

							const old_context = context_stack.pop();
							//log('_DEBUG_PARSING_STACK',"object pop stack (close object)", context_stack.length, old_context );
							val.name = old_context.name;
							parse_context = old_context.context; // this will restore as IN_ARRAY or OBJECT_FIELD
							elements = old_context.elements;
							element_array = old_context.element_array;
							dropContext( old_context );
							if( parse_context == CONTEXT_UNKNOWN ) {
								completed = true;
							}
						}
						else {
							throwError( "Fault while parsing; unexpected", cInt );
						}
						negative = false;
						signSeen = false;
						break;
					case 93/*']'*/:
						if( word == WORD_POS_END ) word = WORD_POS_RESET;
						checkPartialValue( cInt );
						if( parse_context == CONTEXT_IN_ARRAY ) {
							//log('_DEBUG_PARSING', "close array, push last element: %d", val.value_type );
							if( val.value_type != VALUE_UNSET ) {
								arrayPush();
							}
							val.value_type = VALUE_ARRAY;
							val.contains = element_array;
							{
								const old_context = context_stack.pop();
								//log('_DEBUG_PARSING_STACK',"object pop stack (close array)", context_stack.length );
								val.name = old_context.name;
								parse_context = old_context.context;
								elements = old_context.elements;
								element_array = old_context.element_array;
								dropContext( old_context );
							}
							if( parse_context == CONTEXT_UNKNOWN ) {
								completed = true;
							}
						}
						else {
							throwError( `bad context ${parse_context}; fault while parsing`, cInt );// fault
						}
						negative = false;
						signSeen = false;
						break;
					case 44/*','*/:
						if( word == WORD_POS_END ) word = WORD_POS_RESET;  // allow collect new keyword
						checkPartialValue( cInt );
						//log('_DEBUG_PARSING', "comma context:", parse_context, val );
						if( parse_context == CONTEXT_IN_ARRAY ) {
							if( val.value_type == VALUE_UNSET )
								val.value_type = VALUE_EMPTY; // in an array, elements after a comma should init as undefined...

							//log('_DEBUG_PARSING', "back in array; push item %d", val.value_type );
							arrayPush();
							RESET_VAL();
							// undefined allows [,,,] to be 4 values and [1,2,3,] to be 4 values with an undefined at end.
						}
						else if( parse_context == CONTEXT_OBJECT_FIELD_VALUE ) {
							// after an array value, it will have returned to OBJECT_FIELD anyway
							//log('_DEBUG_PARSING', "comma after field value, push field to object: %s", val.name );
							parse_context = CONTEXT_OBJECT_FIELD;
							if( val.value_type != VALUE_UNSET ) {
								objectPush();
								RESET_VAL();
							}else
								throwError( "Unexpected comma after object field name", cInt );
						}
						else {
							status = false;
							throwError( "bad context; excessive commas while parsing;", cInt );// fault
						}
						negative = false;
						signSeen = false;
						break;

					default:
						if( parse_context == CONTEXT_OBJECT_FIELD ) {
							switch( cInt ) {
							case 96://'`':
								if( esStrictCompatible )
									throwError( "Backtick-quoted keys are not allowed when the 'esStrictCompatible' option is set", cInt );
								// falls through
							case 34://'"':
							case 39://'\'':
								if( word == WORD_POS_RESET ) {
									if( val.value_type != VALUE_UNSET )
										throwError( "String begin after previous value", cInt );
									const string_status = gatherString(cInt );
									//log('_DEBUG_PARSING', "string gather for object field name :", val.string, string_status );
									if( string_status ) {
										val.value_type = VALUE_STRING;
									} else {
										gatheringStringFirstChar = cInt;
										gatheringString = true;
									}
								} else {
									throwError( "fault while parsing; quote not at start of field name", cInt );
								}

								break;
							case 10://'\n':
							case 13://'\r':
							case 32://' ':
							case 160://&nbsp:
							case 9://'\t':
							case 11://VT
							case 12://FF
							case 0x2028://LS
							case 0x2029://PS
							case 0xFEFF: // ZWNBS is WS though
								countLine( cInt );
								if( word == WORD_POS_END ) { // allow collect new keyword
									word = WORD_POS_RESET;
								}
								else if( word == WORD_POS_FIELD ) {
									word = WORD_POS_AFTER_FIELD;
								}
								// skip whitespace
								break;
							default:
								if( word == WORD_POS_AFTER_FIELD ) {
									status = false;
									throwError( "fault while parsing; character unexpected", cInt );
								}
								if( word == WORD_POS_RESET ) word = WORD_POS_FIELD;
								val.string += str;
								break; // default
							}
						}
						else switch( cInt ) {
						case 96://'`':
						case 34://'"':
						case 39: {//'\'':
							if( val.value_type === VALUE_UNSET ) {
								requireNumberForSign( cInt );
								const string_status = gatherString( cInt );
								//log('_DEBUG_PARSING', "string gather for object field value :", val.string, string_status, completed, input.n, buf.length );
								if( string_status ) {
									val.value_type = VALUE_STRING;
									word = WORD_POS_END;
								} else {
									gatheringStringFirstChar = cInt;
									gatheringString = true;
								}
							}else throwError( "String unexpected", cInt );
							break;
						}
						case 10://'\n':
						case 32://' ':
						case 160:// &nbsp
						case 9://'\t':
						case 13://'\r':
						case 11://VT
						case 12://FF
						case 0x2028://LS
						case 0x2029://PS
						case 0xFEFF://'\uFEFF':
							countLine( cInt );
							if( word == WORD_POS_END ) {
								word = WORD_POS_RESET;
								signSeen = false;
								if( parse_context == CONTEXT_UNKNOWN ) {
									completed = true;
								}
								break;
							}
							if( word !== WORD_POS_RESET ) { // breaking in the middle of gathering a keyword.
								status = false;
								throwError( "fault parsing whitespace", cInt );
							}
							break;
							//----------------------------------------------------------
							//  catch characters for true/false/null/undefined which are values outside of quotes
						case 116://'t':
							if( word == WORD_POS_RESET ) { checkValueSeparator( cInt ); requireNumberForSign( cInt ); word = WORD_POS_TRUE_1; }
							else if( word == WORD_POS_INFINITY_6 ) word = WORD_POS_INFINITY_7;
							else { status = false; throwError( "fault parsing", cInt ); }// fault
							break;
						case 114://'r':
							if( word == WORD_POS_TRUE_1 ) word = WORD_POS_TRUE_2;
							else { status = false; throwError( "fault parsing", cInt ); }// fault
							break;
						case 117://'u':
							if( word == WORD_POS_TRUE_2 ) word = WORD_POS_TRUE_3;
							else if( word == WORD_POS_NULL_1 ) word = WORD_POS_NULL_2;
							else if( word == WORD_POS_RESET ) { checkValueSeparator( cInt ); requireNumberForSign( cInt ); word = WORD_POS_UNDEFINED_1; }
							else { status = false; throwError( "fault parsing", cInt ); }// fault
							break;
						case 101://'e':
							if( word == WORD_POS_TRUE_3 ) {
								val.value_type = VALUE_TRUE;
								word = WORD_POS_END;
							} else if( word == WORD_POS_FALSE_4 ) {
								val.value_type = VALUE_FALSE;
								word = WORD_POS_END;
							} else if( word == WORD_POS_UNDEFINED_3 ) word = WORD_POS_UNDEFINED_4;
							else if( word == WORD_POS_UNDEFINED_7 ) word = WORD_POS_UNDEFINED_8;
							else { status = false; throwError( "fault parsing", cInt ); }// fault
							break;
						case 110://'n':
							if( word == WORD_POS_RESET ) { checkValueSeparator( cInt ); requireNumberForSign( cInt ); word = WORD_POS_NULL_1; }
							else if( word == WORD_POS_UNDEFINED_1 ) word = WORD_POS_UNDEFINED_2;
							else if( word == WORD_POS_UNDEFINED_6 ) word = WORD_POS_UNDEFINED_7;
							else if( word == WORD_POS_INFINITY_1 ) word = WORD_POS_INFINITY_2;
							else if( word == WORD_POS_INFINITY_4 ) word = WORD_POS_INFINITY_5;
							else { status = false; throwError( "fault parsing", cInt ); }// fault
							break;
						case 100://'d':
							if( word == WORD_POS_UNDEFINED_2 ) word = WORD_POS_UNDEFINED_3;
							else if( word == WORD_POS_UNDEFINED_8 ) { val.value_type=VALUE_UNDEFINED; word = WORD_POS_END; }
							else { status = false; throwError( "fault parsing", cInt ); }// fault
							break;
						case 105://'i':
							if( word == WORD_POS_UNDEFINED_5 ) word = WORD_POS_UNDEFINED_6;
							else if( word == WORD_POS_INFINITY_3 ) word = WORD_POS_INFINITY_4;
							else if( word == WORD_POS_INFINITY_5 ) word = WORD_POS_INFINITY_6;
							else { status = false; throwError( "fault parsing", cInt ); }// fault
							break;
						case 108://'l':
							if( word == WORD_POS_NULL_2 ) word = WORD_POS_NULL_3;
							else if( word == WORD_POS_NULL_3 ) {
								val.value_type = VALUE_NULL;
								word = WORD_POS_END;
							} else if( word == WORD_POS_FALSE_2 ) word = WORD_POS_FALSE_3;
							else { status = false; throwError( "fault parsing", cInt ); }// fault
							break;
						case 102://'f':
							if( word == WORD_POS_RESET ) { checkValueSeparator( cInt ); requireNumberForSign( cInt ); word = WORD_POS_FALSE_1; }
							else if( word == WORD_POS_UNDEFINED_4 ) word = WORD_POS_UNDEFINED_5;
							else if( word == WORD_POS_INFINITY_2 ) word = WORD_POS_INFINITY_3;
							else { status = false; throwError( "fault parsing", cInt ); }// fault
							break;
						case 97://'a':
							if( word == WORD_POS_FALSE_1 ) word = WORD_POS_FALSE_2;
							else if( word == WORD_POS_NAN_1 ) word = WORD_POS_NAN_2;
							else { status = false; throwError( "fault parsing", cInt ); }// fault
							break;
						case 115://'s':
							if( word == WORD_POS_FALSE_3 ) word = WORD_POS_FALSE_4;
							else { status = false; throwError( "fault parsing", cInt ); }// fault
							break;
						case 73://'I':
							if( word == WORD_POS_RESET ) { checkValueSeparator( cInt ); word = WORD_POS_INFINITY_1; }
							else { status = false; throwError( "fault parsing", cInt ); }// fault
							break;
						case 78://'N':
							if( word == WORD_POS_RESET ) { checkValueSeparator( cInt ); word = WORD_POS_NAN_1; }
							else if( word == WORD_POS_NAN_2 ) { val.value_type = negative ? VALUE_NEG_NAN : VALUE_NAN; negative = false; word = WORD_POS_END; }
							else { status = false; throwError( "fault parsing", cInt ); }// fault
							break;
						case 121://'y':
							if( word == WORD_POS_INFINITY_7 ) { val.value_type = negative ? VALUE_NEG_INFINITY : VALUE_INFINITY; negative = false; word = WORD_POS_END; }
							else { status = false; throwError( "fault parsing", cInt ); }// fault
							break;
						case 45://'-':
							if( word == WORD_POS_RESET ) {
								checkValueSeparator( cInt );
								if( esStrictCompatible && signSeen )
									throwError( "Multiple consecutive signs are not allowed when the 'esStrictCompatible' option is set", cInt );
								signSeen = true;
								negative = !negative;
							}
							else { status = false; throwError( "fault parsing", cInt ); }// fault
							break;
						case 43://'+':
							if( word !== WORD_POS_RESET ) { status = false; throwError( "fault parsing", cInt ); }// fault
							else {
								checkValueSeparator( cInt );
								if( esStrictCompatible && signSeen )
									throwError( "Multiple consecutive signs are not allowed when the 'esStrictCompatible' option is set", cInt );
								signSeen = true;
							}
							break;
							//
							//----------------------------------------------------------
						default:
							if( ( cInt >= 48/*'0'*/ && cInt <= 57/*'9'*/ ) || ( cInt == 43/*'+'*/ ) || ( cInt == 46/*'.'*/ ) || ( cInt == 45/*'-'*/ ) ) {
								checkValueSeparator( cInt );
								fromHex = false;
								exponent = false;
								exponent_sign = false;
								exponent_digit = false;
								decimal = false;
								signSeen = false;
								val.string = str;
								input.n = n;
								collectNumber();
							}
							else {
								status = false;
								throwError( "fault parsing", cInt );
							}
							break; // default
						}
						break; // default of high level switch
					}
					if( completed ) {
						if( word == WORD_POS_END ) {
							word = WORD_POS_RESET;
						}
						break;
					}
				}

				if( n == buf.length ) {
					dropBuffer( input );
					if( complete_at_end ) checkPartialValue();
					if( gatheringString || gatheringNumber || parse_context == CONTEXT_OBJECT_FIELD ) {
						retval = 0;
					}
					else {
						if( parse_context == CONTEXT_UNKNOWN && ( val.value_type != VALUE_UNSET || result ) ) {
							completed = true;
							retval = 1;
						}
					}
				}
				else {
					// put these back into the stack.
					input.n = n;
					inQueue.unshift( input );
					retval = 2;  // if returning buffers, then obviously there's more in this one.
				}
				if( completed )
					break;
			}

			if( completed && val.value_type != VALUE_UNSET ) {
				switch( val.value_type ) {
				case VALUE_NUMBER:
					result = ((negative?-1:1) * Number( val.string ));
					break;
				case VALUE_STRING:
					result = val.string;
					break;
				case VALUE_TRUE:
					result = true;
					break;
				case VALUE_FALSE:
					result = false;
					break;
				case VALUE_NULL:
					result = null;
					break;
				case VALUE_UNDEFINED:
					result = undefined;
					break;
				case VALUE_NAN:
					result = NaN;
					break;
				case VALUE_NEG_NAN:
					result = -NaN;
					break;
				case VALUE_INFINITY:
					result = Infinity;
					break;
				case VALUE_NEG_INFINITY:
					result = -Infinity;
					break;
				case VALUE_OBJECT: // never happens
					result = val.contains;
					break;
				case VALUE_ARRAY: // never happens
					result = val.contains;
					break;
				}
				negative = false;
				val.string = '';
				val.value_type = VALUE_UNSET;
			}
			completed = false;
			return retval;
		}
	};
};



const _parser = [Object.freeze( JSON6.begin() )];
let _parse_level = 0;

/**
 * @param {unknown} msg
 * @param {Json6Reviver} [reviver]
 * @param {Json6ParseOptions} [options]
 */
JSON6.parse = function( msg, reviver, options ) {
	//var parser = JSON6.begin();
	const parse_level = _parse_level++;
	if( _parser.length <= parse_level )
		_parser.push( Object.freeze( JSON6.begin() ) );
	const parser = _parser[parse_level];
	if (typeof msg !== "string") msg = String(msg);
	parser.reset( options );
	try {
		if( parser._write( /** @type {string} */ (msg), true ) <= 0 ) {
			// nothing completed: empty document, whitespace, or only comments.
			parser.finalError();
			throw new Error( "No value found in document" );
		}
		let result = parser.value();
		if (typeof reviver === 'function') result = (/**
			 * @param {Record<string, unknown>} holder
			 * @param {string} key
			 * @returns {unknown}
			 */
			function walk(holder, key) {
				const value = holder[key];
				if (value && typeof value === 'object') {
					const record = /** @type {Record<string, unknown>} */ (value);
					for (const k in record) {
						if (Object.prototype.hasOwnProperty.call(record, k)) {
							const v = walk(record, k);
							if (v !== undefined) {
								record[k] = v;
							} else {
								delete record[k];
							}
						}
					}
				}
				return reviver.call(holder, key, value);
			}({'': result}, ''));
		return result;
	} finally {
		_parse_level--;
	}
};

//---------------------------------------------------------------------------
//  Stringify
//---------------------------------------------------------------------------

/**
 * @typedef {((key: string, value: unknown) => unknown) | Array<string|number> | null} Json6Replacer
 */

/**
 * @typedef {object} Json6Stringifier
 * @property {(o?: unknown, r?: Json6Replacer, s?: string|number|null, as?: string) => string|undefined} stringify
 * @property {(q: string) => void} setQuote
 * @property {boolean} ignoreNonEnumerable
 * @property {boolean} sortKeys
 */

/** @type {Json6Stringifier|null} */
JSON6.stringifierActive = null;
JSON6.stringifier = function() {
	const keywords = {	["true"]:true,["false"]:false,["null"]:null,["NaN"]:NaN,["Infinity"]:Infinity,["undefined"]:undefined };
	let useQuote = '"';

	let ignoreNonEnumerable = false;
	// preserves the historical (sorted) output by default; set to `false` to
	// emit keys in their own enumeration order instead.
	let sortKeys = true;

	return {
		/**
		 * @param {unknown} [o]
		 * @param {Json6Replacer} [r]
		 * @param {string|number|null} [s]
		 * @param {string} [as]
		 * @returns {string|undefined}
		 */
		stringify(o,r,s,as) { return stringify(this, o,r,s,as); },
		/**
		 * @param {string} q
		 */
		setQuote(q) { useQuote = q; },
		get ignoreNonEnumerable() { return ignoreNonEnumerable; },
		set ignoreNonEnumerable(val) { ignoreNonEnumerable = val; },
		get sortKeys() { return sortKeys; },
		set sortKeys(val) { sortKeys = val; },
	};

	/**
	 * @param {string} s
	 */
	function getIdentifier(s) {
		if( !s.length ) return useQuote+useQuote;
		// should check also for if any non ident in string...
		return ( ( s in keywords /* [ "true","false","null","NaN","Infinity","undefined"].find( keyword=>keyword===s )*/
			|| /([0-9-])/.test(s[0])
			|| /[\s"'`[\]#{}()<>!+\-*/.:,]/.test( s ) )?(useQuote + JSON6.escape(s) +useQuote):s );
	}

	/**
	 * @param {Json6Stringifier} stringifier
	 * @param {unknown} object
	 * @param {Json6Replacer} [replacer]
	 * @param {string|number|null} [space]
	 * @param {string} [asField]
	 * @returns {string|undefined}
	 */
	function stringify( stringifier, object, replacer, space, asField ) {
		if( object === undefined && typeof replacer !== "function" ) return "undefined";
		/** @type {string} */
		let gap = "";
		/** @type {string} */
		let indent = "";
		const stringifier_ = JSON6.stringifierActive;
		JSON6.stringifierActive = stringifier;

		if( !asField ) {
			asField = "";
		}


		// If the space parameter is a number, make an indent string containing that
		// many spaces.
		if (typeof space === "number") {
			for (let i = 0; i < space; i += 1) {
				indent += " ";
			}

		// If the space parameter is a string, it will be used as the indent string.
		} else if (typeof space === "string") {
			indent = space;
		}

		// If there is a replacer, it must be a function or an array.
		// Otherwise, throw an error.
		const rep = replacer;
		if( replacer && typeof replacer !== "function"
		    && ( typeof replacer !== "object"
		       || typeof replacer.length !== "number"
		   )) {
			throw new Error("JSON6.stringify unknown replacer type.");
		}

		const r  = str( asField, {[asField]:object} );
		JSON6.stringifierActive = stringifier_;
		//DEBUG_STRINGIFY_OUTPUT && console.trace( "Stringify Result:", r );
		return r;


		// from https://github.com/douglascrockford/JSON-js/blob/master/json2.js#L181
		/**
		 * @param {string} key
		 * @param {Record<string, unknown>} holder
		 * @returns {string|undefined}
		 */
		function str(key, holder) {
			// Produce a string from holder[key].
			const mind = gap;
			/** @type {unknown} */
			let value = holder[key];

			if( value !== undefined
				&& value !== null
				&& typeof value === "object"
			    && typeof toJSOX === "function"
			) {
				// is encoding?
				gap += indent;
				gap = mind;
			}
			// If we were called with a replacer function, then call the replacer to
			// obtain a replacement value.

			if (typeof rep === "function") {
				value = rep.call(holder, key, value);
			}

			// What happens next depends on the value's type.
			switch (typeof value) {
			case "string":
				return useQuote + JSON6.escape( value ) + useQuote;
			case "number":
				return '' + value;//useQuote+JSOX.escape( value )+useQuote;
			case "boolean":
				return String(value);
			case "object": {

				//_DEBUG_STRINGIFY && console.log( "ENTERING OBJECT EMISSION WITH:", v );
				//if( v ) return v;

				// Due to a specification blunder in ECMAScript, typeof null is "object",
				// so watch out for that case.
				if (!value) {
					return "null";
				}

				if( Array.isArray( value ) ) {
					// Arrays used to fall through to the object path below and come out
					// as {"0":..,"1":..}.  Holes stay holes ( [1,,3] ) and undefined stays
					// undefined; both are JSON6 syntax and both parse back to what they were.
					const arr = /** @type {unknown[]} */ (value);
					const holder_ = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (arr));
					gap += indent;
					/** @type {string[]} */
					const items = [];
					for( let i = 0; i < arr.length; i++ ) {
						if( !( i in arr ) ) {
							items.push( "" );
							continue;
						}
						const v = str( String( i ), holder_ );
						items.push( v === undefined ? "undefined" : v );
					}
					// a trailing hole needs its own comma, since "[1,]" parses as [1].
					const trailingHole = arr.length > 0 && !( ( arr.length - 1 ) in arr );
					const v = items.length === 0
						? "[]"
						: gap
							? "[\n" + gap + items.join( ",\n" + gap ) + ( trailingHole ? "," : "" ) + "\n" + mind + "]"
							: "[" + items.join( "," ) + ( trailingHole ? "," : "" ) + "]";
					gap = mind;
					return v;
				}

				const record = /** @type {Record<string, unknown>} */ (value);

				// Make an array to hold the partial results of stringifying this object value.

				gap += indent;
				/** @type {string[]} */
				const partial = [];

				// If the replacer is an array, use it to select the members to be stringified.
				if (rep && typeof rep === "object") {
					const length = rep.length;
					//_DEBUG_STRINGIFY && console.log( "Working through replacer" );
					for (let i = 0; i < length; i += 1) {
						if (typeof rep[i] === "string") {
							const k = /** @type {string} */ (rep[i]);
							const v = str(k, record);
							if (v) {
								partial.push(getIdentifier(k) + (
									(gap)
										? ": "
										: ":"
								) + v);
							}
						}
					}
				} else {

					// Otherwise, iterate through all of the keys in the object.
					/** @type {string[]} */
					const keys = [];
					//_DEBUG_STRINGIFY && console.log( "is something in something?", k, value );
					for (const k in record) {
						if( ignoreNonEnumerable )
							if( !Object.prototype.propertyIsEnumerable.call( record, k ) ){
								//_DEBUG_STRINGIFY && console.log( "skipping non-enuerable?", k );
								continue;
							}

						if (Object.prototype.hasOwnProperty.call(record, k)) {
							if( sortKeys ) {
								// sort properties into keys.
								let n;
								for( n = 0; n < keys.length; n++ )
									if( keys[n] > k ) {
										keys.splice(n,0,k );
										break;
									}
								if( n === keys.length )
									keys.push(k);
							} else {
								keys.push(k);
							}
						}
					}
					//_DEBUG_STRINGIFY && console.log( "Expanding object keys:", v, keys );
					for(let n = 0; n < keys.length; n++) {
						const k = keys[n];
						if (Object.prototype.hasOwnProperty.call(record, k)) {
							const v = str(k, record);
							if (v) {
								partial.push(getIdentifier(k)+ (
									(gap)
										? ": "
										: ":"
								) + v);
							}
						}
					}
				}

				// Join all of the member texts together, separated with commas,
				// and wrap them in braces.
				//_DEBUG_STRINGIFY && console.log( "partial:", partial, protoConverter )
				const v = '' +
				        ( partial.length === 0
				        ? "{}"
				        : gap
				                ? "{\n" + gap + partial.join(",\n" + gap) + "\n" + mind + "}"
					        : "{" + partial.join(",") + "}"
				        );
				gap = mind;
				//_DEBUG_STRINGIFY && console.log(" Resulting phrase from this part is:", v );
				return v;
			}
			}
		}
	}
};

/**
 * @typedef {object} Json6StringifyOptions
 * @property {boolean} [sortKeys] When `false`, object keys are emitted in their
 *   own enumeration order instead of sorted. Defaults to `true`.
 */

/**
 * @param {unknown} object
 * @param {Json6Replacer} [replacer]
 * @param {string|number} [space]
 * @param {Json6StringifyOptions} [options]
 * @returns {string|undefined}
 */
JSON6.stringify = function( object, replacer, space, options ) {
	const stringifier = JSON6.stringifier();
	if( options && options.sortKeys === false ) stringifier.sortKeys = false;
	return stringifier.stringify( object, replacer, space );
};

JSON6.version = version;

// CommonJS export; guarded so lib/json6.js can also be loaded directly with a
// <script> tag, where JSON6 is simply left as a global.
/* istanbul ignore next -- the non-CommonJS branch is only reachable from a browser <script> tag */
if( typeof module === "object" && module && module.exports ) module.exports = JSON6;
