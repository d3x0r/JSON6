'use strict';

// Run the benchmarks and say what the figures mean.
//
//   npm run bench                  this working tree, against bench/baseline.json
//   npm run bench -- --save        record this working tree as the baseline
//   npm run bench -- --tags        the last few tags, oldest first, for comparison
//   npm run bench -- --tags --last=12
//   npm run bench -- --tags --since=2025-11-01
//   npm run bench -- --tolerance=15   how much slower than the baseline fails
//   npm run bench -- --only=large-doc-2.2mb,w-large-doc
//   npm run bench -- --refs=1.2.125,abc1234,HEAD   any tags or commits
//   npm run bench -- --native=../vfs/native/vfs_module.cjs   also the C parsers
//
// Every (version, workload) pair is timed in a fresh process, several times
// over, and the fastest figure is kept.  Each of those processes also times the
// built-in JSON on one fixed document, with the same heap; figures are divided
// by that, so a baseline recorded on one machine still means something on
// another, and a slow afternoon does not read as a regression.  A tag sweep
// needs nothing built: each tag's library is a single file, read out of git.

const { execFileSync } = require( 'child_process' );
const fs = require( 'fs' );
const os = require( 'os' );
const path = require( 'path' );

const config = require( './config.cjs' );
const { shared } = require( './corpus.cjs' );

const repoRoot = path.join( __dirname, '..' );
const baselineFile = path.join( __dirname, 'baseline.json' );

const argv = process.argv.slice( 2 );
const has = flag => argv.includes( flag );
const valueOf = ( name, fallback ) => {
	const found = argv.find( a => a.startsWith( '--' + name + '=' ) );
	return found === undefined ? fallback : found.slice( name.length + 3 );
};

const repeats = Number( valueOf( 'repeats', 3 ) );
const tolerance = Number( valueOf( 'tolerance', 15 ) );
const only = valueOf( 'only', null );
const workloads = shared.concat( config.extraWorkloads )
	.filter( w => !only || only.split( ',' ).includes( w.name ) );

function git( args ) {
	return execFileSync( 'git', args, { cwd:repoRoot, encoding:'utf8', maxBuffer:1 << 26 } );
}

// Tags that look like versions, oldest first.  Only the last few by default: a
// version takes a couple of minutes, and there are dozens of tags.
function tagsToSweep( since, last ) {
	const all = git( [ 'for-each-ref', '--sort=creatordate', '--format=%(creatordate:short) %(refname:short)',
	                   'refs/tags' ] )
		.split( '\n' )
		.map( line => line.trim().split( ' ' ) )
		.filter( parts => parts.length === 2 && config.tagFilter.test( parts[1] ) )
		.filter( parts => !since || parts[0] >= since )
		.map( parts => ( { date:parts[0], tag:parts[1] } ) );
	return last > 0 && all.length > last ? all.slice( -last ) : all;
}

// Each tag's library, written out of git into a scratch directory.  Nothing is
// checked out and nothing is built; the published lib/ file is what shipped, so
// it is also what should be measured.
function extractTags( tags ) {
	const dir = fs.mkdtempSync( path.join( os.tmpdir(), config.name.toLowerCase() + '-bench-' ) );
	const out = [];
	for( const { date, tag } of tags ) {
		const file = path.join( dir, tag + '.js' );
		try {
			fs.writeFileSync( file, git( [ 'show', tag + ':' + config.libPath ] ) );
		} catch {
			process.stderr.write( 'skipping ' + tag + ': no ' + config.libPath + ' at that tag\n' );
			continue;
		}
		out.push( { label:tag, date, lib:file } );
	}
	return { dir, targets:out };
}

// A workload's score is its time divided by the time the built-in JSON took on
// the reference workload in the same process.  The iteration counts are fixed,
// so the ratio is comparable between runs and between machines even though it
// is not a per-parse figure.
function measure( targets ) {
	const best = {};
	const total = repeats * targets.length * workloads.length;
	let done = 0;
	for( let repeat = 0; repeat < repeats; repeat++ ) {
		for( const target of targets ) {
			for( const workload of workloads ) {
				done++;
				// a carriage return only helps on a terminal; in a log it makes one
				// unreadable line, so there just say when each version starts
				if( process.stderr.isTTY )
					process.stderr.write( '\r' + done + '/' + total + '  ' + target.label
						+ '  ' + workload.name + '                    ' );
				else if( workload === workloads[0] )
					process.stderr.write( 'pass ' + ( repeat + 1 ) + '/' + repeats
						+ '  ' + target.label + '\n' );
				const slot = best[ target.label ] || ( best[ target.label ] = { scores:{}, ms:{}, errs:{} } );
				let got;
				try {
					const out = execFileSync( process.execPath,
					                          [ path.join( __dirname, 'one.cjs' ), target.lib,
					                            target.label, workload.name ],
					                          { cwd:repoRoot, encoding:'utf8', maxBuffer:1 << 24,
					                            timeout:10 * 60 * 1000 } );
					got = JSON.parse( out.trim().split( '\n' ).pop() );
				} catch ( e ) {
					// a target that dies outright -- the native addon has been seen to
					// fail to map its own heap -- loses that workload, not the whole run
					slot.errs[ workload.name ] = e.status === undefined
						? ( 'no result: ' + String( e.message ).split( '\n' )[0].slice( 0, 50 ) )
						: ( 'exit ' + e.status );
					continue;
				}
				slot.node = got.node;
				slot.ref = got.ref;
				if( got.err ) { slot.errs[ workload.name ] = got.err; continue; }
				const score = got.ms / got.ref;
				if( slot.scores[ workload.name ] === undefined || score < slot.scores[ workload.name ] ) {
					slot.scores[ workload.name ] = score;
					slot.ms[ workload.name ] = got.ms;
				}
			}
		}
	}
	if( process.stderr.isTTY )
		process.stderr.write( '\r                                                            \r' );
	return best;
}

function table( measured, labels ) {
	const width = Math.max( 9, ...labels.map( l => l.length + 2 ) );
	let head = 'workload'.padEnd( 17 ) + labels.map( l => l.padStart( width ) ).join( '' );
	head += labels.length > 1 ? '   first→last' : '        ms';
	console.log( '\n' + config.name + ' -- workload time / reference workload time, lower is better' );
	console.log( head );
	for( const workload of workloads ) {
		const cells = labels.map( label => {
			const slot = measured[ label ];
			if( !slot ) return '-'.padStart( width );
			if( slot.errs[ workload.name ] !== undefined ) return 'err'.padStart( width );
			const score = slot.scores[ workload.name ];
			return score === undefined ? '-'.padStart( width ) : score.toFixed( 3 ).padStart( width );
		} );
		let tail;
		if( labels.length > 1 ) {
			const first = measured[ labels[0] ].scores[ workload.name ];
			const last = measured[ labels[ labels.length - 1 ] ].scores[ workload.name ];
			tail = '   ' + ( first && last
				? ( ( last / first - 1 ) * 100 >= 0 ? '+' : '' ) + ( ( last / first - 1 ) * 100 ).toFixed( 0 ) + '%'
				: '-' ).padStart( 9 );
		} else {
			const ms = measured[ labels[0] ].ms[ workload.name ];
			tail = ms === undefined ? '' : ms.toFixed( 1 ).padStart( 10 );
		}
		console.log( workload.name.padEnd( 17 ) + cells.join( '' ) + tail );
	}
	const first = measured[ labels[0] ];
	console.log( '\nnode ' + first.node + ', best of ' + repeats + ' processes per workload'
		+ ', reference parse ' + ( first.ref * 1000 / 200000 ).toFixed( 3 ) + ' us' );
	for( const label of labels )
		for( const [ name, err ] of Object.entries( measured[ label ].errs ) )
			console.log( label + ' ' + name + ': ' + err );
}

// The C parsers in the sack addon, when a path to it is given.  They are not
// versions of this library and are not swept; they are here to answer "how far
// off is the native one", on exactly the same documents.
function nativeTargets() {
	const given = valueOf( 'native', null );
	if( !given ) return [];
	const module = path.resolve( repoRoot, given );
	if( !fs.existsSync( module ) ) throw new Error( 'no such module: ' + module );
	return [ { label:'sack.JSON', lib:module + '#JSON' },
	         { label:'sack.JSON6', lib:module + '#JSON6' } ];
}

function sweepTags() {
	const named = valueOf( 'refs', null );
	const tags = named
		? named.split( ',' ).map( ref => ( { tag:ref.trim(), date:'' } ) )
		: tagsToSweep( valueOf( 'since', null ), Number( valueOf( 'last', 8 ) ) );
	if( !tags.length ) {
		console.log( 'no tags matched' );
		return;
	}
	const extracted = extractTags( tags );
	const dir = extracted.dir;
	const targets = extracted.targets.concat( nativeTargets() );
	try {
		table( measure( targets ), targets.map( t => t.label ) );
		const dated = extracted.targets.filter( t => t.date );
		if( dated.length )
			console.log( '\ndates: ' + dated.map( t => t.label + ' ' + t.date ).join( ', ' ) );
	} finally {
		fs.rmSync( dir, { recursive:true, force:true } );
	}
}

function benchWorkingTree() {
	const lib = path.join( repoRoot, config.libPath );
	if( !fs.existsSync( lib ) )
		throw new Error( 'no ' + config.libPath + ' -- run the build first' );
	const version = require( path.join( repoRoot, 'package.json' ) ).version;
	const label = version + ' (working tree)';
	const native = nativeTargets();
	const measured = measure( [ { label, lib } ].concat( native ) );
	const slot = measured[ label ];
	if( native.length ) {
		table( measured, [ label ].concat( native.map( t => t.label ) ) );
		return 0;
	}

	if( has( '--save' ) ) {
		const saved = { version, node:slot.node, recorded:new Date().toISOString().slice( 0, 10 ),
		                tolerancePercent:tolerance, scores:{} };
		for( const workload of workloads ) {
			const score = slot.scores[ workload.name ];
			if( score !== undefined ) saved.scores[ workload.name ] = Number( score.toFixed( 4 ) );
		}
		fs.writeFileSync( baselineFile, JSON.stringify( saved, null, '\t' ) + '\n' );
		table( measured, [ label ] );
		console.log( '\nrecorded as the baseline for ' + version );
		return 0;
	}

	table( measured, [ label ] );

	if( !fs.existsSync( baselineFile ) ) {
		console.log( '\nno baseline recorded yet; `npm run bench -- --save` writes one' );
		return 0;
	}
	const baseline = JSON.parse( fs.readFileSync( baselineFile, 'utf8' ) );
	const allowed = baseline.tolerancePercent === undefined ? tolerance : baseline.tolerancePercent;
	console.log( '\nagainst the baseline recorded for ' + baseline.version
		+ ' on ' + baseline.recorded + ', ' + allowed + '% allowed' );
	let worst = null;
	const slower = [];
	for( const workload of workloads ) {
		const was = baseline.scores[ workload.name ];
		const now = slot.scores[ workload.name ];
		if( was === undefined || now === undefined ) continue;
		const change = ( now / was - 1 ) * 100;
		if( worst === null || change > worst.change ) worst = { name:workload.name, change };
		if( change > allowed ) slower.push( { name:workload.name, change, was, now } );
	}
	if( !slower.length ) {
		console.log( 'no workload is more than ' + allowed + '% slower'
			+ ( worst ? ' (worst: ' + worst.name + ' ' + worst.change.toFixed( 1 ) + '%)' : '' ) );
		return 0;
	}
	console.log( 'slower than the baseline:' );
	for( const one of slower )
		console.log( '  ' + one.name.padEnd( 17 ) + one.was.toFixed( 3 ) + ' -> ' + one.now.toFixed( 3 )
			+ '  +' + one.change.toFixed( 1 ) + '%' );
	return 1;
}

if( has( '--tags' ) || valueOf( 'refs', null ) ) {
	sweepTags();
	process.exitCode = 0;
} else {
	process.exitCode = benchWorkingTree();
}
