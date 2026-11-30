'use strict';
const { expect } = require( 'chai' );
const JSON6 = require( '..' );

// The three line endings the README names, built from char codes so that this file's
// own line endings (and any checkout that rewrites them) cannot change what is parsed.
const CR = String.fromCharCode( 13 );
const LF = String.fromCharCode( 10 );
const BS = String.fromCharCode( 92 ); // a single backslash

// A backslash before a line ending continues the string.  A lone CR is a line ending
// too, and used not to end the escape: the character after it was read as an escape
// code, so `"a\<CR>bc"` gave a backspace, `'a\<CR>n'` a newline, `"a\<CR>x.."` a hex
// escape, and `"a\<CR>u.."` threw.  JavaScript reads all of these as continuations.
describe( 'String line continuation', function () {
	describe( 'A lone CR', function () {
		it( 'continues a double-quoted string', function () {
			expect( JSON6.parse( '"a' + BS + CR + 'bc"' ) ).to.equal( 'abc' );
		} );
		it( 'does not let the next character start an escape', function () {
			expect( JSON6.parse( "'a" + BS + CR + "n'" ) ).to.equal( 'an' );
			expect( JSON6.parse( '"a' + BS + CR + 'b"' ) ).to.equal( 'ab' );
			expect( JSON6.parse( '"a' + BS + CR + 't"' ) ).to.equal( 'at' );
			expect( JSON6.parse( '"a' + BS + CR + '0"' ) ).to.equal( 'a0' );
		} );
		it( 'does not let the next character start a hex or unicode escape', function () {
			expect( JSON6.parse( '"a' + BS + CR + 'xbc"' ) ).to.equal( 'axbc' );
			expect( JSON6.parse( '"a' + BS + CR + 'ubc"' ) ).to.equal( 'aubc' );
		} );
		it( 'continues a back-tick string', function () {
			expect( JSON6.parse( '`a' + BS + CR + 'bc`' ) ).to.equal( 'abc' );
		} );
		it( 'lets the closing quote follow it', function () {
			expect( JSON6.parse( '"a' + BS + CR + '"' ) ).to.equal( 'a' );
			expect( JSON6.parse( "'a" + BS + CR + "'" ) ).to.equal( 'a' );
		} );
		it( 'can be followed by another continuation', function () {
			expect( JSON6.parse( '"a' + BS + CR + BS + CR + 'bc"' ) ).to.equal( 'abc' );
		} );
		it( 'leaves a following escape working', function () {
			expect( JSON6.parse( '"a' + BS + CR + BS + 'nbc"' ) ).to.equal( 'a' + LF + 'bc' );
			expect( JSON6.parse( '"a' + BS + CR + BS + 'x41bc"' ) ).to.equal( 'aAbc' );
		} );
	} );

	describe( 'CR LF and LF', function () {
		it( 'treats CR LF as one line ending', function () {
			expect( JSON6.parse( '"a' + BS + CR + LF + 'bc"' ) ).to.equal( 'abc' );
		} );
		it( 'continues at a lone LF', function () {
			expect( JSON6.parse( '"a' + BS + LF + 'bc"' ) ).to.equal( 'abc' );
		} );
		it( 'keeps an LF that is not part of the continuation', function () {
			// \ CR consumed one line ending; the second LF is literal content
			expect( JSON6.parse( '"a' + BS + CR + LF + LF + 'bc"' ) ).to.equal( 'a' + LF + 'bc' );
		} );
	} );

	describe( 'With esStrictCompatible', function () {
		it( 'continues at a lone CR', function () {
			expect( JSON6.parse( '"a' + BS + CR + 'bc"', undefined, { esStrictCompatible:true } ) ).to.equal( 'abc' );
		} );
		it( 'continues at CR LF', function () {
			expect( JSON6.parse( '"a' + BS + CR + LF + 'bc"', undefined, { esStrictCompatible:true } ) ).to.equal( 'abc' );
		} );
		it( 'still rejects an unescaped line ending', function () {
			expect( function () {
				JSON6.parse( '"a' + CR + 'bc"', undefined, { esStrictCompatible:true } );
			} ).to.throw( Error, /Literal line terminators/ );
		} );
	} );

	describe( 'Streamed in pieces', function () {
		it( 'continues when the chunk ends at the CR', function () {
			/** @type {unknown[]} */
			const values = [];
			const parser = JSON6.begin( value => values.push( value ) );
			parser.write( '"a' + BS + CR );
			parser.write( 'bc" ' );
			expect( values ).to.deep.equal( [ 'abc' ] );
		} );
		it( 'treats a CR LF split across chunks as one line ending', function () {
			/** @type {unknown[]} */
			const values = [];
			const parser = JSON6.begin( value => values.push( value ) );
			parser.write( '"a' + BS + CR );
			parser.write( LF + 'bc" ' );
			expect( values ).to.deep.equal( [ 'abc' ] );
		} );
		it( 'continues when the chunk ends at the backslash', function () {
			/** @type {unknown[]} */
			const values = [];
			const parser = JSON6.begin( value => values.push( value ) );
			parser.write( '"a' + BS );
			parser.write( CR + 'bc" ' );
			expect( values ).to.deep.equal( [ 'abc' ] );
		} );
	} );

	describe( 'Agreement with JavaScript', function () {
		it( 'matches what JavaScript reads from the same source', function () {
			const sources = [
				'"a' + BS + CR + 'bc"',
				'"a' + BS + CR + LF + 'bc"',
				'"a' + BS + LF + 'bc"',
				"'a" + BS + CR + "n'",
				'"a' + BS + CR + 'xbc"',
				'"a' + BS + CR + BS + 'nbc"',
			];
			for( const source of sources ) {
				const asJs = new Function( 'return ' + source )();
				expect( JSON6.parse( source ), JSON.stringify( source ) ).to.equal( asJs );
			}
		} );
	} );
} );
