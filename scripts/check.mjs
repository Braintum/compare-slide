// Runs every release check. Independent checks run together; browser tests get the CPU to themselves.
import { spawn } from 'node:child_process';

const stages = [
  ['typecheck', 'lint', 'format:check', 'test', 'build'],
  ['size', 'test:package', 'docs:build'],
  ['test:e2e'],
];

const run = (script) =>
  new Promise((done) => {
    const start = Date.now();
    let output = '';
    const child = spawn('npm', ['run', '--silent', script]);
    for (const stream of [child.stdout, child.stderr])
      stream.on('data', (data) => (output += data));
    child.on('close', (code) => {
      const seconds = ((Date.now() - start) / 1000).toFixed(1);
      console.log(`${code ? 'FAIL' : 'ok  '} ${script} (${seconds}s)`);
      if (code || script === 'size') console.log(output);
      done(code);
    });
  });

for (const stage of stages) {
  const codes = await Promise.all(stage.map(run));
  if (codes.some(Boolean)) process.exit(1);
}
