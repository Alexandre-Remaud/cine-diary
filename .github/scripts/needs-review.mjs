// Decides whether a pull request can be merged without a review.
// Usage: GH_REPO=owner/repo PR=1 BASE_SHA=... HEAD_SHA=... node needs-review.mjs
import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'

const { GH_REPO, PR, BASE_SHA, HEAD_SHA, GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } = process.env

const REQUIRED_CHECKS = ['backend', 'frontend']

const SENSITIVE_PATHS = [
  [/^\.github\//, 'CI or merge rules'],
  [/(^|\/)\.env/, 'environment file'],
  [/(^|\/)(\.npmrc|\.pnpmfile\.\w+|pnpm-workspace\.yaml)$/, 'package manager settings'],
  [/(^|\/)(eslint|vitest|vite|cypress)\.config\.\w+$/, 'configuration of the checks'],
  [/auth|login|register|password|token|jwt|secret|cookie|session|role|user/i, 'authentication'],
  [/^backend\/src\/(index\.ts|middlewares\/)/, 'API entry point or middleware'],
  [/^frontend\/src\/(router|plugins)\//, 'route guards or API client'],
]

const gh = (...args) => execFileSync('gh', ['api', ...args], { encoding: 'utf8' })
const reasons = []

// Without required checks, `gh pr merge --auto` would merge straight away.
const rules = JSON.parse(gh(`repos/${GH_REPO}/rules/branches/main`))
const required = rules
  .filter((rule) => rule.type === 'required_status_checks')
  .flatMap((rule) => rule.parameters.required_status_checks.map((check) => check.context))
for (const check of REQUIRED_CHECKS) {
  if (!required.includes(check)) reasons.push(`the \`${check}\` check is not required on main`)
}

const files = gh(
  '--paginate',
  `repos/${GH_REPO}/pulls/${PR}/files?per_page=100`,
  '--jq',
  '.[] | @json',
)
  .trim()
  .split('\n')
  .filter(Boolean)
  .map((line) => JSON.parse(line))

const { changed_files: changedFiles } = JSON.parse(gh(`repos/${GH_REPO}/pulls/${PR}`))
if (files.length !== changedFiles) reasons.push('the list of changed files is incomplete')

for (const file of files) {
  for (const path of [file.filename, file.previous_filename].filter(Boolean)) {
    const match = SENSITIVE_PATHS.find(([pattern]) => pattern.test(path))
    if (match) reasons.push(`\`${path}\`: ${match[1]}`)
  }
  if (/(^|\/)package\.json$/.test(file.filename)) {
    if (file.status === 'modified') reasons.push(...reviewManifest(file.filename))
    else reasons.push(`\`${file.filename}\`: ${file.status}`)
  }
}

function reviewManifest(path) {
  const read = (ref) =>
    JSON.parse(
      gh(
        '-H',
        'Accept: application/vnd.github.raw+json',
        `repos/${GH_REPO}/contents/${path}?ref=${ref}`,
      ),
    )
  const split = ({ dependencies = {}, devDependencies = {}, ...rest }) => ({
    versions: { ...devDependencies, ...dependencies },
    rest: JSON.stringify(rest),
  })
  const before = split(read(BASE_SHA))
  const after = split(read(HEAD_SHA))
  const found = []

  if (before.rest !== after.rest) found.push(`\`${path}\`: change outside of the dependencies`)
  for (const [name, version] of Object.entries(after.versions)) {
    const previous = before.versions[name]
    if (previous === version) continue
    if (!previous) found.push(`\`${path}\`: new dependency ${name}`)
    else if (!breakingPart(version) || breakingPart(previous) !== breakingPart(version)) {
      found.push(`\`${path}\`: ${name} ${previous} to ${version} is not a minor or patch update`)
    }
  }
  return found
}

// The part of a version that changes on a breaking release: 1.2.3 gives "1", 0.2.3 gives "0.2".
function breakingPart(version) {
  const match = /^[~^]?(\d+)\.(\d+)\.\d+$/.exec(version)
  return match && (match[1] === '0' ? `0.${match[2]}` : match[1])
}

const safe = reasons.length === 0
const report = safe
  ? 'Safe: merged automatically once the checks pass.'
  : ['Waiting for a review:', '', ...reasons.map((reason) => `- ${reason}`)].join('\n')

console.log(report)
if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `${report}\n`)
if (GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, `safe=${safe}\n`)
