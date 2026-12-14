import { execFileSync } from 'node:child_process';

const repo = 'swyp16-team-vs/frontend';
function gh(...args) {
  return execFileSync('gh', args, { encoding: 'utf8' }).trim();
}

const ref = (branch) => gh('api', 'repos/' + repo + '/commits/' + branch, '--jq', '.sha');
const main = ref('main');
const dev = ref('dev');
console.log('main', main, '\ndev ', dev);
if (main !== dev) {
  console.log(
    'dev 대비 main',
    gh(
      'api',
      'repos/' + repo + '/compare/' + dev + '...' + main,
      '--jq',
      '{ahead_by,behind_by,status}',
    ),
  );
}
for (const project of [repo, 'swyp16-team-vs/backend']) {
  const prs = gh(
    'pr',
    'list',
    '-R',
    project,
    '--limit',
    '50',
    '--json',
    'number,title,author,baseRefName,isDraft,url',
    '--jq',
    '.[] | [.author.login, (if .isDraft then "Draft" else "PR" end), .baseRefName, .title, .url] | @tsv',
  );
  console.log(project, '\n' + (prs || '열린 PR 없음'));
}
console.log('최근 dev 푸시 검사 및 배포 이력 (실제 응답은 pnpm smoke:dev로 확인)');
console.log(
  gh(
    'run',
    'list',
    '-R',
    repo,
    '--workflow',
    'fe-checks.yml',
    '--branch',
    'dev',
    '--event',
    'push',
    '--limit',
    '4',
    '--json',
    'headSha,status,conclusion,url',
    '--jq',
    '.[] | [.headSha,.status,.conclusion,.url] | @tsv',
  ) || '이력 없음',
);
