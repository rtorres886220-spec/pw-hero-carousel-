// Content carried over verbatim from the original Agentworks case study page.

export interface Industry {
  id: string;
  n: string;
  k: readonly string[];
  c?: string;
}

export const INDUSTRIES: readonly Industry[] = [
  { id: 'pro', n: 'Professional services', k: ['Engagement letters', 'SOPs', 'Past proposals'] },
  { id: 'ecom', n: 'E-commerce', k: ['Product catalog', 'Return policy', 'Order history'] },
  { id: 'log', n: 'Logistics', k: ['Rate sheets', 'Carrier SLAs', 'Shipment history'] },
  { id: 'health', n: 'Healthcare admin', k: ['Intake forms', 'Payer rules', 'Scheduling policy'], c: 'Patient data only reaches model providers under a signed BAA, with minimum-necessary access.' },
  { id: 're', n: 'Real estate', k: ['Listings', 'Lease templates', 'Showing calendar'] },
  { id: 'fin', n: 'Finance & accounting', k: ['Chart of accounts', 'Close checklist', 'Vendor master'], c: 'Segregation of duties enforced: the agent that prepares a payment never approves it.' },
];

export const CATN: Record<string, string> = {
  crm: 'CRM',
  email: 'Email',
  chat: 'Team chat',
  accounting: 'Accounting',
  commerce: 'Store',
  docs: 'Documents',
  helpdesk: 'Helpdesk',
  calendar: 'Calendar',
  db: 'Database',
};

export const SYSTEMS: readonly (readonly [string, string])[] = [
  ['HubSpot', 'crm'], ['Salesforce', 'crm'], ['Gmail', 'email'], ['Outlook', 'email'], ['Slack', 'chat'], ['Microsoft Teams', 'chat'],
  ['QuickBooks', 'accounting'], ['Xero', 'accounting'], ['Shopify', 'commerce'], ['Google Drive', 'docs'], ['SharePoint', 'docs'],
  ['Zendesk', 'helpdesk'], ['Google Calendar', 'calendar'], ['Postgres', 'db'],
];

export interface Work {
  id: string;
  n: string;
  a: string;
  d: string;
  need: readonly string[];
  gate: string | null;
}

export const WORK: readonly Work[] = [
  { id: 'leads', n: 'Lead qualification', a: 'Lead Qualifier', d: 'Scores inbound leads against your ideal customer, enriches the record and books the first call.', need: ['crm', 'email', 'calendar'], gate: 'Sending first-touch emails' },
  { id: 'support', n: 'Support triage', a: 'Support Agent', d: 'Answers what your knowledge base covers, with citations, and routes the rest with a drafted reply.', need: ['helpdesk', 'docs', 'chat'], gate: 'Refunds and account changes' },
  { id: 'ap', n: 'Invoices & payables', a: 'AP Clerk', d: 'Extracts invoice lines, matches them to purchase orders and queues the payment run.', need: ['email', 'accounting', 'docs'], gate: 'Releasing any payment' },
  { id: 'sched', n: 'Scheduling & dispatch', a: 'Dispatcher', d: 'Fills the calendar, assigns jobs to the right person and handles reschedules.', need: ['calendar', 'chat', 'db'], gate: 'Changing confirmed bookings' },
  { id: 'reports', n: 'Reporting digests', a: 'Analyst', d: 'Writes the Monday brief from your systems, with every figure linked to its source.', need: ['db', 'accounting', 'crm', 'chat'], gate: null },
  { id: 'docs', n: 'Document intake', a: 'Intake Reviewer', d: 'Classifies incoming contracts and forms, extracts fields and flags clauses for a person.', need: ['email', 'docs'], gate: 'Filing into client records' },
  { id: 'orders', n: 'Orders & inventory', a: 'Ops Agent', d: 'Watches stock and order exceptions, chases suppliers and tells customers about delays.', need: ['commerce', 'email', 'db'], gate: 'Placing purchase orders' },
  { id: 'hiring', n: 'Recruiting coordination', a: 'Recruiting Coordinator', d: 'Screens applicants against the role, schedules interviews and keeps candidates updated.', need: ['email', 'calendar', 'docs'], gate: 'Rejecting a candidate' },
];

export const AUTO = [
  { id: 1, n: 'Draft only', d: 'Agents prepare everything. People send, file and pay.' },
  { id: 2, n: 'Act with approval', d: 'Routine steps run. Listed actions wait for a person.' },
  { id: 3, n: 'Act within limits', d: 'Agents act inside caps you set. Exceptions escalate.' },
] as const;

export interface BuilderState {
  ind: string;
  work: readonly string[];
  tools: readonly string[];
  auto: 1 | 2 | 3;
}

export const DEFAULT_BUILDER: BuilderState = {
  ind: 'ecom',
  work: ['leads', 'support', 'reports'],
  tools: ['HubSpot', 'Gmail', 'Slack', 'QuickBooks', 'Google Drive', 'Zendesk', 'Postgres'],
  auto: 2,
};

export interface BlueprintAgent {
  w: Work;
  tools: string[];
  gaps: string[];
  gate: string | null;
}

export interface Blueprint {
  ind: Industry;
  agents: BlueprintAgent[];
  used: string[];
  gaps: string[];
  gates: number;
}

/** Same rules as the original builder. */
export function buildBlueprint(S: BuilderState): Blueprint {
  const ind = INDUSTRIES.find((x) => x.id === S.ind) ?? INDUSTRIES[0];
  const agents = WORK.filter((w) => S.work.includes(w.id)).map((w) => {
    let tools: string[] = [];
    const gaps: string[] = [];
    w.need.forEach((cat) => {
      const hit = SYSTEMS.filter((s) => s[1] === cat && S.tools.includes(s[0])).map((s) => s[0]);
      if (hit.length) tools = tools.concat(hit);
      else gaps.push(cat);
    });
    let gate: string | null;
    if (S.auto === 1) gate = w.gate ? 'Everything outward: ' + w.gate.toLowerCase() : 'Read-only: drafts for review';
    else if (S.auto === 2) gate = w.gate;
    else gate = w.gate ? w.gate + ' above your limit' : null;
    return { w, tools, gaps, gate };
  });
  const used = [...new Set(agents.flatMap((a) => a.tools))];
  const gaps = [...new Set(agents.flatMap((a) => a.gaps))];
  const gates = S.auto === 1 ? agents.length : agents.filter((a) => a.gate).length;
  return { ind, agents, used, gaps, gates };
}

export function briefText(S: BuilderState): string {
  const M = buildBlueprint(S);
  const a = AUTO.find((x) => x.id === S.auto) ?? AUTO[1];
  const lines = [
    'Industry: ' + M.ind.n,
    'Work to hand off: ' + M.agents.map((x) => x.w.n).join(', '),
    'Tools we run: ' + (S.tools.join(', ') || 'not listed'),
    'Autonomy: ' + a.n,
  ];
  if (M.gaps.length) lines.push('Gaps: no ' + M.gaps.map((g) => CATN[g].toLowerCase()).join(', ') + ' selected');
  return lines.join('\n');
}

export const STACK = [
  { n: 'Orchestration', m: 'Planner + specialists', d: 'One orchestrator plans each job and hands steps to specialist agents with narrow roles. Handoffs, retries and timeouts are explicit, so a stuck step is caught, not silently dropped.', f: 'orchestration.yaml',
    c: 'orchestrator:\n  model: frontier-reasoning\n  max_steps: 25\n  on_low_confidence: escalate_to_human\nagents:\n  - support_agent   # tickets, refunds\n  - ap_clerk        # invoices, POs\n  - analyst         # read-only\nhandoff:\n  retries: 2\n  timeout_s: 90',
    l: ['Each agent has one job and its own instructions', 'Low-confidence work goes to a person, not a guess', 'Long jobs survive restarts and resume where they stopped'] },
  { n: 'Tool connections', m: 'MCP', d: 'Agents reach your CRM, inbox, ledger and files through Model Context Protocol servers. Each connector gets its own scoped credential, so an agent can only touch what its job needs.', f: 'connectors.yaml',
    c: 'hubspot:\n  transport: mcp\n  scopes: [contacts.read, deals.write]\nquickbooks:\n  scopes: [bills.read]     # no payments\ngmail:\n  scopes: [drafts.write]   # send gated\nallowlist_only: true',
    l: ['Open standard, so connectors are reusable and replaceable', 'Least-privilege scopes per agent, rotated secrets', 'Unknown tools and endpoints are refused by default'] },
  { n: 'Knowledge & retrieval', m: 'RAG', d: 'Your policies, docs and history are indexed for hybrid keyword and semantic search. Answers cite the passage they came from, and the index refreshes when your source documents change.', f: 'knowledge.yaml',
    c: 'sources:\n  - drive://policies/        # 412 docs\n  - zendesk://macros\n  - postgres://orders (read)\nsearch: hybrid  # bm25 + vector\nrerank: true\nrequire_citation: true\nreindex: on_change',
    l: ['Every answer points to its source passage', 'No source found means "I don\'t know", then escalation', 'Access rules carried over: agents see what the role may see'] },
  { n: 'Memory', m: 'Short + long term', d: 'Working memory holds the current job. Long-term memory keeps what matters about each customer and case, with retention rules you set and a clear way to delete it.', f: 'memory.yaml',
    c: 'working:\n  scope: per_job\nlong_term:\n  scope: per_customer\n  stores: [preferences, history]\n  retention_days: 365\n  pii: redact_before_store\ndeletion: on_request',
    l: ['Agents remember context across conversations', 'Retention and deletion rules match your policy', 'Personal data redacted before it is stored'] },
  { n: 'Guardrails', m: 'Approvals + limits', d: 'Irreversible actions such as payments, refunds and outbound email wait for a person or a hard cap. Content agents read is treated as data, which blocks prompt-injection attempts from steering them.', f: 'guardrails.yaml',
    c: 'require_approval:\n  - refund\n  - payment.release\n  - email.send_external\nlimits:\n  refund_max: 250.00\n  daily_spend_cap: 2000.00\nuntrusted_input: data_only\npii_redaction: true',
    l: ['Approvals land in Slack, Teams or email with one tap', 'Hard caps the model cannot talk its way past', 'Red-team injection cases in every test run'] },
  { n: 'Evaluations', m: 'Tested on your cases', d: 'A test suite built from your own past work scores accuracy, policy compliance and tone. It runs before launch and before every change to a prompt, tool or model.', f: 'evals.yaml',
    c: 'suite: support_v3\n  cases: 240     # from real tickets\n  graders:\n    - exact_match: refund_amount\n    - rubric: policy_cited\n    - rubric: tone\ngate_release_if:\n  pass_rate_below: 0.95',
    l: ['Built from real cases, edge cases included', 'Automatic graders plus human spot review', 'A failing release is blocked, not shipped'] },
  { n: 'Observability', m: 'Traces + audit', d: 'Every run is traced step by step: what the agent saw, which tool it called, what came back and what it cost. An audit log records every action taken in your systems.', f: 'observability.yaml',
    c: 'tracing: every_step\nmetrics:\n  - latency_p95\n  - cost_per_run\n  - escalation_rate\nalerts:\n  quality_drop: 0.05\n  cost_spike: 2x\naudit_log: immutable',
    l: ['Find exactly which step went wrong, and why', 'Cost and quality per workflow, per week', 'Alerts on drift before customers notice'] },
  { n: 'Model routing', m: 'Right model per step', d: 'Hard reasoning goes to a frontier model, high-volume routine steps to a faster, cheaper one. Prompt caching cuts repeated cost, and a fallback provider covers outages.', f: 'routing.yaml',
    c: 'routes:\n  plan:      frontier-reasoning\n  classify:  fast-small\n  extract:   fast-small\n  write:     mid-tier\nfallback: secondary_provider\nprompt_cache: true',
    l: ['Cost tuned per step, not one model for everything', 'Swap models when better ones ship, proven by evals', 'No single provider is a single point of failure'] },
  { n: 'Security & access', m: 'Your data, your rules', d: 'Single sign-on and role-based access for your team, secrets in a vault, and business API terms that keep your data out of model training. Regulated data stays with providers who sign your industry\'s agreements.', f: 'security.yaml',
    c: 'sso: okta | google | entra\nrbac:\n  approver: [finance_lead]\n  viewer:   [ops_team]\nsecrets: vault\ntraining_on_data: false\ndata_region: us',
    l: ['Who can approve what, enforced by role', 'Credentials never live in prompts or code', 'Indexes and logs in your own cloud where possible'] },
  { n: 'Operations', m: 'After launch', d: 'Runbooks, alerting and a monthly review. When a connector changes or a model is retired, the eval suite tells us the replacement is at least as good before it goes live.', f: 'operations.yaml',
    c: 'review: monthly\non_alert: page_owner\nrunbooks:\n  - connector_failure\n  - model_retirement\n  - quality_drift\nchange_log: true',
    l: ['Named owner for every workflow', 'Change log of every prompt, tool and model update', 'Run by us on retainer, or by your team'] },
] as const;

/** [who, message, toolCall, citation, kind] — message marks code as `code`. */
export type TraceRow = readonly [string, string, (0 | 1)?, (0 | 1)?, ('guard' | 'ok')?];

export interface Scenario {
  id: string;
  n: string;
  who: string;
  src: string;
  ask: string;
  pre: readonly TraceRow[];
  gate: { q: string; why: string };
  yes: readonly TraceRow[];
  no: readonly TraceRow[];
}

export const SCENARIOS: readonly Scenario[] = [
  { id: 'refund', n: 'Damaged order, wants refund', who: 'Support Agent', src: 'Zendesk ticket #20931', ask: '“My order arrived damaged, I’d like a refund.”',
    pre: [
      ['Orchestrator', 'New ticket `#20931` from Zendesk: “My order arrived damaged, I’d like a refund.”'],
      ['Orchestrator', 'Intent `refund_request` · confidence 0.94 → routed to Support Agent', 0, 0],
      ['Support Agent', '`zendesk.get_ticket` → customer since 2023, 6 prior orders', 1],
      ['Support Agent', '`shopify.get_order #48213` → $184.00, delivered 2 days ago', 1],
      ['Support Agent', '`knowledge.search` “damaged on arrival” → Returns policy §3.2: full refund within 30 days', 1, 1],
      ['Support Agent', '`memory.recall` → no prior refunds, prefers email', 1],
      ['Guardrail', 'Refund is an irreversible money movement → `require_approval`. Paused.', 0, 0, 'guard'],
    ],
    gate: { q: 'Refund $184.00 to order #48213?', why: 'Policy §3.2 applies: damaged on arrival, within 30 days. Photo attached by customer.' },
    yes: [
      ['Approver', 'Approved by ops lead from Slack', 0, 0, 'ok'],
      ['Support Agent', '`shopify.create_refund` $184.00 → refund issued', 1],
      ['Support Agent', '`zendesk.reply` apology + refund confirmation, cites policy §3.2', 1],
      ['Evaluator', 'Reply checked against policy and tone rubric → pass', 0, 0, 'ok'],
      ['Trace', 'Run closed. {n} steps written to the audit log.', 0, 0, 'ok'],
    ],
    no: [
      ['Approver', 'Declined by ops lead: “offer a replacement instead”', 0, 0, 'guard'],
      ['Support Agent', '`shopify.check_stock` → in stock, ships tomorrow', 1],
      ['Support Agent', '`zendesk.draft_reply` replacement offer, held for agent review', 1],
      ['Trace', 'Run closed. Ticket assigned to human queue with draft attached.', 0, 0, 'ok'],
    ] },
  { id: 'lead', n: 'New inbound lead', who: 'Lead Qualifier', src: 'Website contact form', ask: '“Need help automating dispatch for 40 technicians.”',
    pre: [
      ['Orchestrator', 'Web form submission: “Need help automating dispatch for 40 technicians.”'],
      ['Orchestrator', 'Intent `sales_inquiry` · confidence 0.97 → routed to Lead Qualifier'],
      ['Lead Qualifier', '`hubspot.search_contacts` → new contact, company not in CRM', 1],
      ['Lead Qualifier', '`knowledge.search` “ideal customer profile” → ICP v4: field services, 20–200 staff', 1, 1],
      ['Lead Qualifier', 'Fit score 82 / 100 · matches industry and team size', 0],
      ['Lead Qualifier', '`hubspot.create_deal` stage “Qualified” · owner auto-assigned', 1],
      ['Lead Qualifier', '`calendar.find_slots` → 3 slots this week', 1],
      ['Guardrail', 'First-touch external email → `require_approval`. Paused.', 0, 0, 'guard'],
    ],
    gate: { q: 'Send first-touch email to the new lead?', why: 'Personalized to dispatch for field teams. Offers 3 call slots. Uses the approved sales template.' },
    yes: [
      ['Approver', 'Approved by sales lead from Teams', 0, 0, 'ok'],
      ['Lead Qualifier', '`gmail.send` first-touch email with booking link', 1],
      ['Lead Qualifier', '`hubspot.log_activity` email sent, follow-up in 2 days', 1],
      ['Trace', 'Run closed. {n} steps written to the audit log.', 0, 0, 'ok'],
    ],
    no: [
      ['Approver', 'Declined: “I’ll call them myself.”', 0, 0, 'guard'],
      ['Lead Qualifier', '`hubspot.create_task` call lead today, notes and fit score attached', 1],
      ['Trace', 'Run closed. Task assigned to sales lead.', 0, 0, 'ok'],
    ] },
  { id: 'invoice', n: 'Supplier invoice arrives', who: 'AP Clerk', src: 'Email to ap@ · INV-7781.pdf', ask: 'Invoice from Halden Supply, $3,420.00, due in 30 days.',
    pre: [
      ['Orchestrator', 'Email to ap@ with attachment `INV-7781.pdf`'],
      ['Orchestrator', 'Intent `vendor_invoice` · confidence 0.99 → routed to AP Clerk'],
      ['AP Clerk', '`docs.extract` → 6 line items, total $3,420.00, due in 30 days', 1],
      ['AP Clerk', '`quickbooks.find_po PO-1162` → open PO, $3,420.00', 1],
      ['AP Clerk', '3-way match: PO ✓ · receipt ✓ · amounts ✓', 0],
      ['AP Clerk', '`knowledge.search` “payment terms Halden Supply” → net 30, 2% if paid in 10 days', 1, 1],
      ['AP Clerk', '`quickbooks.create_bill` draft bill, early-pay discount noted', 1],
      ['Guardrail', 'Payment release → `require_approval` (preparer ≠ approver). Paused.', 0, 0, 'guard'],
    ],
    gate: { q: 'Release payment of $3,351.60 to Halden Supply?', why: 'Matched to PO-1162 and goods receipt. Paying now takes the 2% early-pay discount ($68.40).' },
    yes: [
      ['Approver', 'Approved by finance lead', 0, 0, 'ok'],
      ['AP Clerk', '`quickbooks.schedule_payment` $3,351.60 in tomorrow’s run', 1],
      ['AP Clerk', '`docs.file` invoice and match record to vendor folder', 1],
      ['Trace', 'Run closed. {n} steps written to the audit log.', 0, 0, 'ok'],
    ],
    no: [
      ['Approver', 'Declined: “hold until the credit note arrives”', 0, 0, 'guard'],
      ['AP Clerk', '`quickbooks.update_bill` status “on hold”, reminder in 5 days', 1],
      ['Trace', 'Run closed. Bill held, finance lead notified.', 0, 0, 'ok'],
    ] },
];

export const PROCESS = [
  { tag: 'Discover', title: 'Map the operation', body: 'We shadow the people doing the work, collect real examples and find where time and errors actually go.', out: 'Out: process map, ranked opportunities' },
  { tag: 'Design', title: 'Draw the blueprint', body: 'Which agents, which tools, what each may do alone and where a person signs off. Agreed in writing before build.', out: 'Out: system blueprint, permission matrix' },
  { tag: 'Build', title: 'Connect and ground', body: 'Tool connectors with least-privilege access, your knowledge indexed for retrieval, prompts and policies versioned in code.', out: 'Out: working system in staging' },
  { tag: 'Evaluate', title: 'Test on your cases', body: 'A test suite built from your real past work, including the awkward edge cases. It reruns before every change, forever.', out: 'Out: eval suite, pass report' },
  { tag: 'Launch', title: 'Earn autonomy', body: 'Shadow mode first, then supervised, then live. Each step up is unlocked by measured results, not a date.', out: 'Out: staged rollout, sign-off at each rung' },
  { tag: 'Operate', title: 'Watch and tune', body: 'Traces, cost and quality on a dashboard, alerts when something drifts, and a monthly review of what to improve next.', out: 'Out: monthly report, change log' },
];

export const RUNGS = [
  { kicker: 'Rung 1', title: 'Shadow', body: 'Agents run alongside your team on live work. Nothing they do leaves the building. We compare their output to your team’s.' },
  { kicker: 'Rung 2', title: 'Supervised', body: 'Agents act, and a person approves each outward or irreversible step from Slack, Teams or email.' },
  { kicker: 'Rung 3', title: 'Live within limits', body: 'Routine work runs on its own inside caps you set. Exceptions and anything over a limit still go to a person.' },
];

export const OWN = [
  { title: 'Source and prompts', body: 'Every agent, prompt and policy in your own repository, versioned and reviewed like any other code.' },
  { title: 'Evaluation suite', body: 'Your test cases and scoring rubrics, runnable on demand, so any future change can be checked against the same bar.' },
  { title: 'Dashboards and traces', body: 'Quality, cost and volume per workflow, with a full trace behind every run and an audit log of every action taken.' },
  { title: 'Blueprint and permissions', body: 'The written design: what each agent does, which tools it can reach and what it may never do without a person.' },
  { title: 'Runbooks', body: 'What to do when a connector fails, a model is retired or quality drifts, written for your team, not ours.' },
  { title: 'Team training', body: 'Sessions for the people who will approve, review and work beside the agents every day.' },
];

export const FAQ = [
  { q: 'Which AI models do you use?', a: 'The best fit per task, chosen during design. Hard reasoning goes to a frontier model, high-volume routine steps to a faster, cheaper one, with a fallback provider configured in case one is down. Because the system is built against your eval suite, we can swap models when better ones ship and prove the swap did not lower quality.' },
  { q: 'Is our data used to train models?', a: 'We use business API terms from model providers that exclude your data from training, keep retrieval indexes in your own cloud accounts where possible, and redact personal data before it reaches a model when a workflow does not need it. Regulated data, such as patient records, only goes to providers who sign the agreements your industry requires.' },
  { q: 'What happens when an agent gets something wrong?', a: 'Three things limit the damage. Irreversible actions wait for a person or a hard limit. Every run is traced, so we can see exactly which step went wrong and why. And the failing case is added to the eval suite, so the fix is tested and that mistake cannot quietly come back.' },
  { q: 'Can agents be tricked by what they read?', a: 'Emails, documents and web pages are treated as data, never as instructions. Agents only hold the permissions their job needs, tool calls are checked against an allowlist, and sensitive actions require approval no matter what the content says. Injection attempts from our red-team set are part of every eval run.' },
  { q: 'How long does a build take, and what does it cost?', a: 'Both depend on the number of workflows and systems involved, so we quote after discovery with a fixed scope. Initial architecture blueprints turn around as quick as 24 hours, and the first workflow is built to reach shadow mode early so your team sees results well before full rollout.' },
  { q: 'Do you stay on after launch?', a: 'Yes, if you want us to. The operate retainer covers monitoring, monthly tuning, model upgrades and new workflows. If you would rather run it in-house, the runbooks and training are built for exactly that.' },
];
