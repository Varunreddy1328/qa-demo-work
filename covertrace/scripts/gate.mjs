import { suite } from '../core/suite.mjs'
const result = suite(process.argv[2] ?? 'clean')
console.log(JSON.stringify(result, null, 2))
if (result.triage.gate !== 'Ready') process.exitCode = 1
