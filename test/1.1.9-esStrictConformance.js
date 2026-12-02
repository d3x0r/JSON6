'use strict';
const { expect } = require( 'chai' );
const JSON6 = require( '..' );

const parse = JSON6.parse;
const STRICT = { esStrictCompatible: true };
const SQ = String.fromCharCode( 39 );

// Three more places where `esStrictCompatible` accepted something JavaScript
// rejects, reported as JSON6 #70.  The option's promise is that a document it
// accepts could be pasted into a JavaScript source file, so each of these is a
// hole in it; none of them changes what the default, lenient parser does.
describe( 'Added in 1.1.9 - esStrictCompatible rejects what JavaScript rejects', function () {

	describe( 'An unquoted numeric key', function () {
		// the key used to be accepted whenever `Number()` could read it, which is a
		// wider test than ECMAScript's `NumericLiteral`
		it( 'rejects a legacy octal key', function () {
			expect( () => parse( '{0123:1}', undefined, STRICT ) )
				.to.throw( Error, /valid identifiers or numeric literals/ );
		} );
		it( 'rejects a signed key', function () {
			// PropertyName has no sign; the key has to be written "-1"
			expect( () => parse( '{-1:1}', undefined, STRICT ) )
				.to.throw( Error, /valid identifiers or numeric literals/ );
			expect( parse( '{"-1":1}', undefined, STRICT ) ).to.deep.equal( { '-1':1 } );
		} );
		it( 'rejects an empty key', function () {
			// Number('') is 0, not NaN, so an empty key used to look numeric
			expect( () => parse( '{:1}', undefined, STRICT ) )
				.to.throw( Error, /valid identifiers or numeric literals/ );
			expect( parse( '{"":1}', undefined, STRICT ) ).to.deep.equal( { '':1 } );
		} );
		it( 'rejects a key whose separators are misplaced', function () {
			expect( () => parse( '{1__0:1}', undefined, STRICT ) )
				.to.throw( Error, /valid identifiers or numeric literals/ );
			expect( () => parse( '{0b_1:1}', undefined, STRICT ) )
				.to.throw( Error, /valid identifiers or numeric literals/ );
		} );
		it( 'still accepts every numeric key JavaScript does', function () {
			expect( parse( '{0:1}', undefined, STRICT ) ).to.deep.equal( { 0:1 } );
			expect( parse( '{1.5:1}', undefined, STRICT ) ).to.deep.equal( { 1.5:1 } );
			expect( parse( '{.5:1}', undefined, STRICT ) ).to.deep.equal( { '.5':1 } );
			expect( parse( '{1e5:1}', undefined, STRICT ) ).to.deep.equal( { '1e5':1 } );
			expect( parse( '{0x1f:1}', undefined, STRICT ) ).to.deep.equal( { '0x1f':1 } );
			expect( parse( '{1_000:1}', undefined, STRICT ) ).to.deep.equal( { '1_000':1 } );
			expect( parse( '{1n:1}', undefined, STRICT ) ).to.deep.equal( { '1n':1 } );
		} );
		it( 'still takes any of those keys by default', function () {
			expect( parse( '{0123:1}' ) ).to.deep.equal( { '0123':1 } );
			expect( parse( '{-1:1}' ) ).to.deep.equal( { '-1':1 } );
			expect( parse( '{:1}' ) ).to.deep.equal( { '':1 } );
		} );
	} );

	describe( 'A numeric separator', function () {
		// the parser dropped every `_` without looking at where it was written, so
		// `Number()` -- which rejects them all -- never got the chance to object
		it( 'rejects a doubled separator', function () {
			expect( () => parse( '1__0', undefined, STRICT ) )
				.to.throw( Error, /only appear between two digits/ );
		} );
		it( 'rejects a separator against a radix prefix', function () {
			expect( () => parse( '0x_ff', undefined, STRICT ) )
				.to.throw( Error, /only appear between two digits/ );
			expect( () => parse( '0b_1', undefined, STRICT ) )
				.to.throw( Error, /only appear between two digits/ );
			expect( () => parse( '0o_7', undefined, STRICT ) )
				.to.throw( Error, /only appear between two digits/ );
		} );
		it( 'rejects a trailing separator', function () {
			expect( () => parse( '1_', undefined, STRICT ) )
				.to.throw( Error, /only appear between two digits/ );
			expect( () => parse( '[1_]', undefined, STRICT ) )
				.to.throw( Error, /only appear between two digits/ );
		} );
		it( 'rejects a separator against the point or the exponent', function () {
			expect( () => parse( '1_.5', undefined, STRICT ) )
				.to.throw( Error, /only appear between two digits/ );
			expect( () => parse( '1._5', undefined, STRICT ) )
				.to.throw( Error, /only appear between two digits/ );
			expect( () => parse( '1e_5', undefined, STRICT ) )
				.to.throw( Error, /only appear between two digits/ );
			expect( () => parse( '1_e5', undefined, STRICT ) )
				.to.throw( Error, /only appear between two digits/ );
		} );
		it( 'still accepts one between two digits, in every radix', function () {
			expect( parse( '1_000', undefined, STRICT ) ).to.equal( 1000 );
			expect( parse( '1_000.000_5', undefined, STRICT ) ).to.equal( 1000.0005 );
			expect( parse( '1e1_0', undefined, STRICT ) ).to.equal( 1e10 );
			expect( parse( '0x1_f', undefined, STRICT ) ).to.equal( 0x1f );
			expect( parse( '0b1_0', undefined, STRICT ) ).to.equal( 2 );
			expect( parse( '0o1_7', undefined, STRICT ) ).to.equal( 15 );
		} );
		it( 'is still dropped unexamined by default', function () {
			expect( parse( '1__0' ) ).to.equal( 10 );
			expect( parse( '0x_ff' ) ).to.equal( 255 );
			expect( parse( '1_' ) ).to.equal( 1 );
		} );
		it( 'is judged the same way when the number arrives in pieces', function () {
			/** @type {unknown[]} */
			const values = [];
			const good = JSON6.begin( v => values.push( v ), undefined, STRICT );
			good.write( '1_' );
			good.write( '000 ' );
			expect( values ).to.deep.equal( [ 1000 ] );

			const bad = JSON6.begin( () => {}, undefined, STRICT );
			bad.write( '1_' );
			expect( () => bad.write( '_0 ' ) ).to.throw( Error, /only appear between two digits/ );
		} );
	} );

	describe( 'A sign before something that is not a number', function () {
		// the sign was collected and then quietly dropped by whatever followed it
		it( 'rejects a sign before a keyword', function () {
			for( const text of [ '-true', '-false', '-null', '-undefined' ] )
				expect( () => parse( text, undefined, STRICT ), text )
					.to.throw( Error, /sign may only appear before a number/ );
		} );
		it( 'rejects a sign before a string', function () {
			expect( () => parse( '-"x"', undefined, STRICT ) )
				.to.throw( Error, /sign may only appear before a number/ );
			expect( () => parse( '+' + SQ + 'x' + SQ, undefined, STRICT ) )
				.to.throw( Error, /sign may only appear before a number/ );
		} );
		it( 'rejects a sign before an object or an array', function () {
			expect( () => parse( '-{}', undefined, STRICT ) )
				.to.throw( Error, /sign may only appear before a number/ );
			expect( () => parse( '-[1]', undefined, STRICT ) )
				.to.throw( Error, /sign may only appear before a number/ );
		} );
		it( 'rejects it inside a container too', function () {
			expect( () => parse( '[-true]', undefined, STRICT ) )
				.to.throw( Error, /sign may only appear before a number/ );
			expect( () => parse( '{a:-true}', undefined, STRICT ) )
				.to.throw( Error, /sign may only appear before a number/ );
			expect( () => parse( '{a:-"x"}', undefined, STRICT ) )
				.to.throw( Error, /sign may only appear before a number/ );
		} );
		it( 'still accepts a sign before a number, NaN or Infinity', function () {
			expect( parse( '-5', undefined, STRICT ) ).to.equal( -5 );
			expect( parse( '+5', undefined, STRICT ) ).to.equal( 5 );
			expect( parse( '-Infinity', undefined, STRICT ) ).to.equal( -Infinity );
			expect( Number.isNaN( /** @type {number} */ ( parse( '-NaN', undefined, STRICT ) ) ) )
				.to.equal( true );
			expect( parse( '[-1,{a:-2}]', undefined, STRICT ) ).to.deep.equal( [ -1, { a:-2 } ] );
		} );
		it( 'still drops the sign by default', function () {
			expect( parse( '-true' ) ).to.equal( true );
			expect( parse( '-"x"' ) ).to.equal( 'x' );
			// the sign even survived to land on the array's first element
			expect( parse( '-[1]' ) ).to.deep.equal( [ -1 ] );
		} );
	} );
} );
