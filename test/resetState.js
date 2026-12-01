'use strict';
const { expect } = require( 'chai' );
const JSON6 = require( '..' );

// JSON6.parse() hands every document to a pooled parser and calls reset() first, so
// anything reset() leaves behind is carried into the next document.  Two pieces of
// state were left: the completed value, and the number lexer.
describe( 'reset() clears the parser', function () {
	describe( 'the pending value (#68)', function () {
		it( 'does not report a value for a comment-only document', function () {
			expect( () => JSON6.parse( '// x' ) ).to.throw( /No value found/ );
		} );
		it( 'still does not after a parse threw part way through an array', function () {
			// this used to return the half-built [1] from the failed parse
			expect( () => JSON6.parse( '[1,' ) ).to.throw();
			expect( () => JSON6.parse( '// x' ) ).to.throw( /No value found/ );
		} );
		it( 'still does not after a parse threw part way through an object', function () {
			expect( () => JSON6.parse( '{a:1 b:2}' ) ).to.throw();
			expect( () => JSON6.parse( '// c' ) ).to.throw( /No value found/ );
		} );
		it( 'still does not for whitespace alone after a failed parse', function () {
			expect( () => JSON6.parse( '{a:' ) ).to.throw();
			expect( () => JSON6.parse( '   ' ) ).to.throw( /No value found/ );
		} );
		it( 'parses the next real document correctly', function () {
			expect( () => JSON6.parse( '[1,' ) ).to.throw();
			expect( JSON6.parse( '{a:2}' ) ).to.deep.equal( { a:2 } );
		} );
	} );

	describe( 'the number lexer (#69)', function () {
		it( 'does not flush a half-read number after reset()', function () {
			// a number is not finished until something follows it, so '12' is still
			// pending here; it used to be delivered as 0 ahead of the real value
			/** @type {unknown[]} */
			const got = [];
			const p = JSON6.begin( v => got.push( v ) );
			p.write( '12' );
			p.reset();
			p.write( '"y" ' );
			expect( got ).to.deep.equal( [ 'y' ] );
		} );
		it( 'does not flush one left inside an unfinished array', function () {
			/** @type {unknown[]} */
			const got = [];
			const p = JSON6.begin( v => got.push( v ) );
			p.write( '[1,2' );
			p.reset();
			p.write( '"x" ' );
			expect( got ).to.deep.equal( [ 'x' ] );
		} );
		it( 'is unaffected when nothing was pending', function () {
			/** @type {unknown[]} */
			const got = [];
			const p = JSON6.begin( v => got.push( v ) );
			p.reset();
			p.write( '"z" ' );
			expect( got ).to.deep.equal( [ 'z' ] );
		} );
		it( 'reads a number normally after a reset mid-number', function () {
			/** @type {unknown[]} */
			const got = [];
			const p = JSON6.begin( v => got.push( v ) );
			p.write( '12' );
			p.reset();
			p.write( '34 ' );
			expect( got ).to.deep.equal( [ 34 ] );
		} );
		it( 'does not carry a radix prefix into the next number', function () {
			// fromHex survived with the rest of the number state
			/** @type {unknown[]} */
			const got = [];
			const p = JSON6.begin( v => got.push( v ) );
			p.write( '0x1f' );
			p.reset();
			p.write( '12 ' );
			expect( got ).to.deep.equal( [ 12 ] );
		} );
		it( 'does not carry decimal or exponent state into the next number', function () {
			/** @type {unknown[]} */
			const got = [];
			const p = JSON6.begin( v => got.push( v ) );
			p.write( '1.2e+' );
			p.reset();
			p.write( '3.5 ' );
			expect( got ).to.deep.equal( [ 3.5 ] );
		} );
	} );
} );
