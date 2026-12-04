// Lists the e2e tests that failed first and passed on CI's retry ("flaky" in Playwright's JSON
// report), so a one-off failure stays visible without failing the build. One section per report
// (the e2e, pwa and sub-path suites each write their own). Appends Markdown to the GitHub job
// summary ($GITHUB_STEP_SUMMARY) when set, else prints it. Never fails the job.
// Usage: node scripts/flaky-summary.mjs report.json [more.json …]   (default: reports/e2e.json)
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { basename } from 'node:path'

const files = process.argv.length > 2 ? process.argv.slice(2) : ['reports/e2e.json']
const out = (text) =>
  process.env.GITHUB_STEP_SUMMARY
    ? appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`)
    : console.log(text)

// suites nest (file → describe → …); specs hold one test per project
function flakyTests(report) {
  const flaky = []
  const walk = (suite, path) => {
    const here = suite.title ? [...path, suite.title] : path
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        if (test.status === 'flaky')
          flaky.push(`${[...here, spec.title].join(' › ')} (${spec.file}:${spec.line})`)
      }
    }
    for (const child of suite.suites ?? []) walk(child, here)
  }
  for (const suite of report.suites ?? []) walk(suite, [])
  return flaky
}

out('### E2E flaky tests')
for (const file of files) {
  const name = basename(file, '.json')
  if (!existsSync(file)) {
    out(`\n**${name}:** no report (the suite didn't run or didn't finish).`)
    continue
  }
  const flaky = flakyTests(JSON.parse(readFileSync(file, 'utf-8')))
  out(
    flaky.length === 0
      ? `\n**${name}:** none — every test passed on its first try.`
      : `\n**${name}:** ${flaky.length} passed only on retry:\n\n${flaky.map((t) => `- ${t}`).join('\n')}`
  )
}
