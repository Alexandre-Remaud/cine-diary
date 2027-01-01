// Decides whether a pull request can be merged without a review.
// Usage: GH_REPO=owner/repo BASE_BRANCH=main HEAD_BRANCH=... HEAD_SHA=... node needs-review.mjs
import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'

const { GH_REPO, BASE_BRANCH, HEAD_BRANCH, HEAD_SHA, GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } =
  process.env

const REQUIRED_CHECKS = ['backend', 'frontend']

const SENSITIVE_PATHS = [
  [/^\.github\//, 'CI or merge rules'],
  [/(^|\/)\.env/, 'environment file'],
  [/^(Dockerfile$|\.dockerignore$|server\/)/, 'production image or server'],
  [/(^|\/)(\.npmrc|\.pnpmfile\.\w+|pnpm-workspace\.yaml)$/, 'package manager settings'],
  [/(^|\/)(eslint|vitest|vite|cypress)\.config\.\w+$/, 'configuration of the checks'],
  [/auth|login|register|password|token|jwt|secret|cookie|session|role|user/i, 'authentication'],
  [/^backend\/src\/((index|app)\.ts|middlewares\/)/, 'API entry point or middleware'],
  [/^backend\/src\/(models|services\/(?!tmdb))/, 'stored data'],
  [/(^|\/)(db|database|drizzle|migrations?)(\/|\.)|\.sql$/, 'stored data'],
  [/^frontend\/src\/(router|plugins)\//, 'route guards or API client'],
]

const gh = (...args) => execFileSync('gh', ['api', ...args], { encoding: 'utf8' })
const reasons = []

const query = new URLSearchParams({
  state: 'open',
  base: BASE_BRANCH,
  head: `${GH_REPO.split('/')[0]}:${HEAD_BRANCH}`,
})
const [pull] = JSON.parse(gh(`repos/${GH_REPO}/pulls?${query}`))
if (!pull) finish(`No open pull request from ${HEAD_BRANCH} to ${BASE_BRANCH}.`, false)
if (pull.draft) reasons.push('it is a draft')
if (pull.head.sha !== HEAD_SHA) reasons.push('it has newer commits than the ones checked')

// Without required checks, `gh pr merge --auto` would merge straight away.
const rules = JSON.parse(gh(`repos/${GH_REPO}/rules/branches/${BASE_BRANCH}`))
const required = rules
  .filter((rule) => rule.type === 'required_status_checks')
  .flatMap((rule) => rule.parameters.required_status_checks.map((check) => check.context))
for (const check of REQUIRED_CHECKS) {
  if (!required.includes(check))
    reasons.push(`the \`${check}\` check is not required on ${BASE_BRANCH}`)
}

const files = gh(
  '--paginate',
  `repos/${GH_REPO}/pulls/${pull.number}/files?per_page=100`,
  '--jq',
  '.[] | @json',
)
  .trim()
  .split('\n')
  .filter(Boolean)
  .map((line) => JSON.parse(line))

const { changed_files: changedFiles } = JSON.parse(gh(`repos/${GH_REPO}/pulls/${pull.number}`))
if (files.length !== changedFiles) reasons.push('the list of changed files is incomplete')

// The lockfile decides which code is installed, whatever package.json says
if (files.some((file) => /(^|\/)pnpm-lock\.yaml$/.test(file.filename)) && !isFromDependabot())
  reasons.push('the lockfile was not written by Dependabot')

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

// GitHub signs the commits of Dependabot: nobody else can make one that is verified in its name
function isFromDependabot() {
  const commits = JSON.parse(gh(`repos/${GH_REPO}/pulls/${pull.number}/commits?per_page=100`))
  return (
    pull.user.login === 'dependabot[bot]' &&
    commits.every(
      ({ author, commit }) =>
        author?.login === 'dependabot[bot]' && commit.verification?.verified,
    )
  )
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
  const before = split(read(pull.base.sha))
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

if (reasons.length === 0) finish('Safe: merging.', true)
finish(['Waiting for a review:', '', ...reasons.map((reason) => `- ${reason}`)].join('\n'), false)

function finish(report, safe) {
  console.log(report)
  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `${report}\n`)
  if (GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, `safe=${safe}\npr=${pull?.number ?? ''}\n`)
  process.exit()
}
