'use strict';

// What `bench/run.cjs` needs to know about this repository.
module.exports = {
	// shown in the report
	name: 'JSON6',
	// the single file `git show <tag>:<libPath>` pulls out of each tag, which has
	// to be a self-contained CommonJS module exporting `parse`
	libPath: 'lib/json6.js',
	// tags to consider in a `--tags` sweep
	tagFilter: /^\d+\.\d+\.\d+$/,
	// workloads beyond the shared set in corpus.cjs
	extraWorkloads: []
};
