'use strict';

// The documents the benchmarks parse, and the values they write back out.
//
// The parse workloads use the same strings the mocha benchmarks in
// test/benchmarks/ have always used, at lower iteration counts -- those files
// run one to five million iterations each, which is most of why `npm test`
// takes a minute, and since they assert nothing about the timings they can tell
// you only what the machine felt like that afternoon.  The large document and
// the stringify workloads are new: nothing in test/benchmarks/ exercises either,
// and a parser can regress badly on a big document, or a stringifier regress
// while every parse case stays flat, with nothing here to notice.
//
// Each workload's data is built by its own `make()`, which run.cjs calls in a
// process of its own.  That is not tidiness: measuring them all in one process
// gave swings of two and three times between neighbouring patch releases, in
// both directions, because the live heap of the other workloads' data decided
// how often the collector ran during this one.
//
// `op` is 'parse' (of `text`, or of `list` rotated so that no two consecutive
// parses see the same string) or 'stringify' (of `value`, or of `list`
// likewise).  `builtin` says whether the built-in JSON can handle the case at
// all, which is only used to skip it when measuring the built-in itself.

// The reference workload: the built-in JSON parsing this, this many times, is
// what every figure is divided by, so that a baseline recorded on one machine
// still means something on another.  It is measured in the same process as the
// workload it normalises.
const REF_TEXT = '{"a":{"b":{"c":{"d":123}}}}';
const REF_ITERS = 200000;

function makeLargeData( rowCount ) {
	const rows = [];
	for( let i = 0; i < rowCount; i++ )
		rows.push( { id:i, name:'row ' + i, tags:[ 'a', 'b', 'c' ],
		             nested:{ x:i * 1.5, ok:( i % 2 ) === 0, s:'text value ' + i }, nil:null } );
	return { rows:rows };
}

function makeVariedKeys( count ) {
	const out = [];
	for( let i = 0; i < count; i++ )
		out.push( '{"a' + i + '":{"b' + i + '":{"c' + i + '":{"d' + i + '":123}}}}' );
	return out;
}

function makeVariedValues( count ) {
	const out = [];
	for( let i = 0; i < count; i++ )
		out.push( { [ 'a' + i ]:{ [ 'b' + i ]:{ [ 'c' + i ]:{ [ 'd' + i ]:123 } } } } );
	return out;
}

const text = t => () => ( { text:t } );
const value = v => () => ( { value:v } );

const shared = [
	{ name:'nested-object',   iters:200000, builtin:true,  from:'json6ObjectArrays.js', make:text( REF_TEXT ) },
	{ name:'nested-array',    iters:200000, builtin:true,  from:'json6ObjectArrays.js', make:text( '[1,[2,[3,[4,5]]]]' ) },
	{ name:'simple-string',   iters:200000, builtin:true,  from:'json6StringTest.js',   make:text( '"Simple String value"' ) },
	{ name:'escaped-string',  iters:200000, builtin:true,  from:'json6StringTest.js',   make:text( '"Si\\t \\r\\n   lue"' ) },
	{ name:'number',          iters:200000, builtin:true,  from:'json6NumberTest.js',   make:text( '-1234' ) },
	{ name:'object-number',   iters:200000, builtin:false, from:'json6NumberTest.js',   make:text( '{a:1234}' ) },
	{ name:'decimal-object',  iters:200000, builtin:false, from:'json6NumberTest.js',   make:text( '{a:0.1234}' ) },
	{ name:'hex-array',       iters:200000, builtin:false, from:'json6NumberTest.js',   make:text( '[-0x1f9d]' ) },
	{ name:'varied-keys',     iters:100000, builtin:true,  from:'json6ObjectArrays.js',
	  make:() => ( { list:makeVariedKeys( 10000 ) } ) },
	{ name:'large-doc-2.2mb', iters:5,      builtin:true,  from:'(new)',
	  make:() => ( { text:JSON.stringify( makeLargeData( 20000 ) ) } ) },

	// the other direction; nothing in test/benchmarks/ times this at all
	{ name:'w-nested-object', iters:200000, op:'stringify', builtin:true, from:'(new)', make:value( { a:{ b:{ c:{ d:123 } } } } ) },
	{ name:'w-nested-array',  iters:200000, op:'stringify', builtin:true, from:'(new)', make:value( [ 1, [ 2, [ 3, [ 4, 5 ] ] ] ] ) },
	{ name:'w-string',        iters:200000, op:'stringify', builtin:true, from:'(new)', make:value( 'Simple String value' ) },
	{ name:'w-escaped',       iters:200000, op:'stringify', builtin:true, from:'(new)', make:value( 'Si\t \r\n   lue' ) },
	{ name:'w-number',        iters:200000, op:'stringify', builtin:true, from:'(new)', make:value( -1234 ) },
	{ name:'w-varied-keys',   iters:100000, op:'stringify', builtin:true, from:'(new)',
	  make:() => ( { list:makeVariedValues( 10000 ) } ) },
	{ name:'w-large-doc',     iters:5,      op:'stringify', builtin:true, from:'(new)',
	  make:() => ( { value:makeLargeData( 20000 ) } ) },
];

module.exports = {
	shared, REF_TEXT, REF_ITERS,
	makeLargeData, makeVariedKeys, makeVariedValues
};
