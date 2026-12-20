// Reference run copied from the public job log. A static demo cannot launch CI.
export const ciReceipt = {
  id: 'CT-104',
  mode: 'Qwen2.5 0.5B · llama.cpp',
  at: '2026-12-20T10:36:56.019Z',
  verdict: 'Ready',
  choices: {
    analyst: 'M-05',
    designer: 'inactive policy',
    author: 'low loss',
    engineer: 'ordered audit events',
    reporter: 'review the boundary pair',
  },
  trace: [
    {
      role: 'analyst',
      engine: 'Qwen2.5 0.5B · llama.cpp',
      decision: 'M-05',
    },
    {
      role: 'policy MCP',
      selected: 'M-04',
      corrected: true,
      evidence: 'Collision losses of ₹1,00,000 or more require human review.',
    },
    {
      role: 'designer',
      engine: 'Qwen2.5 0.5B · llama.cpp',
      decision: 'inactive policy',
    },
    {
      role: 'author',
      engine: 'Qwen2.5 0.5B · llama.cpp',
      decision: 'low loss',
    },
    {
      role: 'engineer',
      engine: 'Qwen2.5 0.5B · llama.cpp',
      decision: 'ordered audit events',
    },
    {
      role: 'quality MCP',
      gate: 'Ready',
      checks: 18,
      negativeControl: 'boundary',
      caughtBy: 'POL-03',
    },
    {
      role: 'Playwright runner',
      passed: 7,
      total: 7,
      error: null,
    },
    {
      role: 'reporter',
      engine: 'Qwen2.5 0.5B · llama.cpp',
      decision: 'review the boundary pair',
    },
  ],
  results: [
    {
      id: 'CT-104-01',
      pass: true,
      durationMs: 33,
    },
    {
      id: 'CT-104-02',
      pass: true,
      durationMs: 36,
    },
    {
      id: 'CT-104-03',
      pass: true,
      durationMs: 12,
    },
    {
      id: 'CT-104-04',
      pass: true,
      durationMs: 11,
    },
    {
      id: 'CT-104-05',
      pass: true,
      durationMs: 17,
    },
    {
      id: 'CT-104-06',
      pass: true,
      durationMs: 16,
    },
    {
      id: 'UI',
      pass: true,
      durationMs: 423,
    },
  ],
  run: '50614155061',
  commit: '96466450c1707122b8d2e1550fa691b8e1fd1f32',
  artifact: '17360888507',
}
