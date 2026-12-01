'use strict';

// Time one version on one workload, in a process of its own, and print the
// figures as one line of JSON for run.cjs to collect.  One workload per process
// so that the data the other workloads need is not on the heap while this one
// is timed, and so the reference figure this one is divided by is measured
// under the same conditions.
//
// usage: node bench/one.cjs <libFile|"builtin"> <label> <workload>
//
// libFile may be "<module>#<member>" to reach a parser held under a property,
// as the native addon holds sack.JSON and sack.JSON6.

const { shared, REF_TEXT, REF_ITERS } = require( './corpus.cjs' );
const config = require( './config.cjs' );

const libArg = process.argv[2];
const label = process.argv[3] || libArg;
const wanted = process.argv[4];
const passes = Number( process.env.BENCH_PASSES || 3 );

const workload = shared.concat( config.extraWorkloads ).find( w => w.name === wanted );
if( !workload ) throw new Error( 'no such workload: ' + wanted );

let parse, stringify;
if( libArg === 'builtin' ) {
	parse = JSON.parse;
	stringify = JSON.stringify;
} else {
	const hash = libArg.indexOf( '#' );
	const loaded = hash < 0 ? require( libArg )
		: require( libArg.slice( 0, hash ) )[ libArg.slice( hash + 1 ) ];
	if( !loaded ) throw new Error( 'nothing at ' + libArg );
	const root = loaded.parse ? loaded : ( loaded.default || loaded );
	if( typeof root.parse !== 'function' )
		throw new Error( libArg + ' does not export parse()' );
	parse = root.parse.bind( root );
	// every version this far back has a stringifier, but say so rather than
	// reporting a zero if one ever does not
	stringify = typeof root.stringify === 'function' ? root.stringify.bind( root ) : null;
}

// Best of `passes`, not the mean: the fastest run is the one least disturbed by
// whatever else the machine was doing.
function best( run, iters, count ) {
	let low = Infinity;
	for( let pass = 0; pass < count; pass++ ) {
		const started = process.hrtime.bigint();
		run( iters );
		const ms = Number( process.hrtime.bigint() - started ) / 1e6;
		if( ms < low ) low = ms;
	}
	return low;
}

const data = workload.make();
const one = workload.op === 'stringify' ? data.value : data.text;
const list = data.list;

function runnerFor( fn ) {
	if( list ) {
		const len = list.length;
		return count => { let r; for( let i = 0; i < count; i++ ) r = fn( list[ i % len ] ); return r; };
	}
	return count => { let r; for( let i = 0; i < count; i++ ) r = fn( one ); return r; };
}

const refRunner = count => { let r; for( let i = 0; i < count; i++ ) r = JSON.parse( REF_TEXT ); return r; };

const fn = workload.op === 'stringify' ? stringify : parse;
let ms = null, err = null;
if( !fn ) err = 'no stringify() in this version';
else try {
	// once outside the timing, both to warm up and to find out whether this
	// version can handle this case at all
	fn( list ? list[0] : one );
	ms = best( runnerFor( fn ), workload.iters, passes );
} catch ( e ) {
	err = String( e.message ).split( '\n' )[0].slice( 0, 60 );
}

// The yardstick, in this same process, with this same heap.
refRunner( 1000 );
const ref = best( refRunner, REF_ITERS, 2 );

console.log( JSON.stringify( {
	label, workload:wanted, ref, ms, err, iters:workload.iters, passes, node:process.version
} ) );
