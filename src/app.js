import { parts, sources, capabilities, layers, glossary, tasks } from './data.js';
import { icon } from './icons.js';
import { quiz, quizAction, syncQuiz } from './quiz.js';
import { RobotViewer } from './robot.js';

const $ = (s) => document.querySelector(s);
const safe = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
function stored(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    $('#announcer').textContent = 'This browser cannot save local preferences. You can keep exploring.';
  }
}
let config = stored('go2-explorer-config', { lidar: 'unknown', battery: 'unknown', force: 'unknown' });
let completed = stored('go2-explorer-checklist', []);
let selected = 'lidar',
  route = 'explore',
  category = 'All parts',
  activeLayer = 'application',
  activeCapability = 'walk',
  clawScenario = 'status';
const routes = [
  ['explore', 'cube', 'Explore the robot'],
  ['quiz', 'clipboard', 'Field quiz'],
  ['sensors', 'radar', 'Sensors & perception'],
  ['capabilities', 'walk', 'What it can do'],
  ['software', 'layers', 'How it works'],
  ['openclaw', 'chat', 'Plan OpenClaw'],
  ['reference', 'book', 'My robot & reference'],
];
const titles = {
  explore: ['Explore the Go2.', 'Select a part to see how it works. Drag the model to rotate it.'],
  quiz: ['Field quiz.', 'Choose a numbered marker on the robot or pick a part from the list.'],
  sensors: ['How it senses the world.', 'Different sensors answer different questions.'],
  capabilities: ['From sensing to doing.', 'Understand what comes built in—and what you would build.'],
  software: ['Inside the control loop.', 'Separate task planning, movement requests and physical feedback.'],
  openclaw: ['Give your Go2 a new interface.', 'A proposed path from conversation to verified robot tools.'],
  reference: ['Notes and sources.', 'Keep known hardware separate from open questions.'],
};

$('#app').innerHTML =
  `<aside class="sidebar"><a href="#explore" class="brand" aria-label="Go2 field guide home"><span class="brand-mark">${icon('cube')}</span><span>go2<span class="brand-period">.</span><small>FIELD GUIDE</small></span></a><div class="edition"><span class="dot"></span> UNITREE GO2 EDU</div><nav aria-label="Guide sections">${routes.map(([id, i, title]) => `<a href="#${id}" data-nav="${id}">${icon(i)}<span>${title}</span>${icon('chevron', 'nav-arrow')}</a>`).join('')}</nav><div class="sidebar-footer"><div class="local-label">${icon('book')} Independent field guide</div><p><a href="https://github.com/maxihuang123-svg/go2-explorer" target="_blank" rel="noopener noreferrer">Source on GitHub ↗</a></p><div class="sidebar-meta"><span>Interactive 3D guide</span><span>v1.1</span></div></div></aside><div class="app-main"><header class="topbar"><div class="breadcrumb">Unitree <span>/</span> Go2 EDU <span>/</span> <b id="crumb">Explore</b></div><a class="configuration-link" href="#reference">${icon('settings')}<span>Hardware notes</span>${icon('chevron')}</a></header><main id="main" tabindex="-1"><div class="page-heading"><div><h1 id="page-title"></h1><p id="page-description"></p></div><span class="learning-badge">${icon('book')} Learn by exploring</span></div><div id="page-content"></div></main><footer class="page-footer"><span>Independent learning guide · Model adapted from Unitree MuJoCo</span><a href="#reference">Sources & configuration ${icon('arrow')}</a></footer></div>`;

const viewerWrap = document.createElement('section');
viewerWrap.className = 'viewer-wrap';
viewerWrap.setAttribute('aria-label', 'Interactive robot workbench');
document.querySelectorAll('[data-nav]').forEach((link, i) => {
  link.setAttribute(
    'aria-label',
    [
      'Explore the robot',
      'Field quiz',
      'Sensors & perception',
      'Abilities: what it can do',
      'Software: how it works',
      'Plan OpenClaw',
      'My robot & reference',
    ][i],
  );
  const label = document.createElement('small');
  label.className = 'mobile-nav-name';
  label.textContent = ['Explore', 'Quiz', 'Sensors', 'Abilities', 'Software', 'OpenClaw', 'Reference'][i];
  link.append(label);
});
viewerWrap.innerHTML = `<div class="viewer-top"><span class="viewer-name">Go2 EDU <span>3D explorer</span></span><span class="offline-indicator"><span></span> Educational model</span></div><div class="viewer-toolbar"><div class="segmented" aria-label="Camera presets"><button data-view="perspective" class="active" aria-label="3D perspective view">3D</button><button data-view="side">Side</button><button data-view="front">Front</button><button data-view="top">Top</button></div><div class="view-toggles"><button id="coverage-toggle" aria-pressed="false">${icon('radar')}<span>Sensor view</span></button><button id="explode-toggle" aria-pressed="false">${icon('layers')}<span>Separate legs</span></button></div></div><div id="robot-canvas" class="robot-canvas"></div><div class="model-bottom"><span class="model-hint">${icon('cube')} Drag to orbit <span>·</span> Scroll to zoom <span>·</span> Select a part</span><div class="model-buttons"><button id="label-toggle" class="icon-button" aria-label="Hide part labels" aria-pressed="true">${icon('eye')}</button><button id="zoom-in" class="icon-button" aria-label="Zoom in">${icon('plus')}</button><button id="zoom-out" class="icon-button" aria-label="Zoom out">${icon('minus')}</button><button id="reset-view" class="icon-button" aria-label="Reset 3D view">${icon('reset')}</button></div></div><div id="model-note" class="model-note" hidden>Coverage is schematic, not calibrated. Internal locations are approximate.</div><div id="motion-note" class="motion-note" hidden><span>Illustrative joint motion · no robot connected</span><button id="stop-motion">${icon('stop')} Stop</button></div>`;
viewerWrap.querySelector('#coverage-toggle').setAttribute('aria-label', 'Sensor view');
viewerWrap.querySelector('#explode-toggle').setAttribute('aria-label', 'Separate legs');
let viewer;
const refs = (ids) =>
  `<div class="source-links">${ids.map((id) => `<a href="${sources[id].url}" target="_blank" rel="noopener noreferrer">${sources[id].title} ${icon('external')}</a>`).join('')}</div>`;

function partDetail(id) {
  const p = parts.find((p) => p.id === id);
  const tag =
    p.id === 'lidar'
      ? config.lidar === 'unknown'
        ? p.tag
        : `Your selection · ${config.lidar.toUpperCase()}`
      : p.id === 'battery'
        ? config.battery === 'unknown'
          ? p.tag
          : `Your selection · ${Number(config.battery).toLocaleString()} mAh`
        : p.id === 'feet'
          ? config.force === 'unknown'
            ? p.tag
            : `Your selection · ${config.force === 'yes' ? 'force sensors fitted' : 'no physical force sensors'}`
          : p.tag;
  return `<div class="detail-topline"><span class="part-category">${p.category}</span><span class="part-index">PART ${p.number}</span></div><div class="part-heading"><span class="large-part-icon">${icon(p.icon)}</span><h2>${p.title}</h2></div><span class="part-tag ${/unconfirmed|depend|approximate|schematic|Verify/.test(tag) ? 'uncertain' : ''}">${safe(tag)}</span><p class="part-intro">${p.intro}</p><div class="part-explainer"><h3>What it does</h3><p>${p.does}</p><h3>What to understand</h3><p>${p.limit}</p></div><dl class="spec-table">${p.specs.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>${p.footnote ? `<p class="fine-print">${p.footnote}</p>` : ''}<details class="detail-disclosure"><summary>${icon('code')} Data & developer access ${icon('chevron')}</summary><p>${p.signals}</p></details><div class="claw-connection">${icon('chat')}<div><h3>For your OpenClaw idea</h3><p>${p.connection}</p></div></div><details class="detail-disclosure"><summary>${icon('book')} Source notes ${icon('chevron')}</summary>${refs(p.sources)}<p class="fine-print">Checked 27 Oct 2026. Exact fitted hardware remains to be verified.</p></details><div class="part-stepper"><button data-part="${parts[(parts.indexOf(p) + parts.length - 1) % parts.length].id}">Previous part</button><button data-part="${parts[(parts.indexOf(p) + 1) % parts.length].id}">Next part ${icon('arrow')}</button></div>`;
}

function partsIndex() {
  return `<section class="parts-index"><div class="section-heading"><h2>Find a part</h2><span>${parts.length} systems to explore</span></div><div class="part-filters" aria-label="Filter parts">${['All parts', 'Perception', 'Movement', 'Systems'].map((c) => `<button data-filter="${c}" aria-pressed="${category === c}" class="${category === c ? 'active' : ''}">${c}</button>`).join('')}</div><div class="parts-grid">${parts
    .filter((p) => category === 'All parts' || p.category === category)
    .map(
      (p) =>
        `<button class="part-row ${p.id === selected ? 'active' : ''}" data-part="${p.id}" aria-pressed="${p.id === selected}"><span class="part-number">${p.number}</span>${icon(p.icon)}<span><b>${p.title}</b><small>${p.short}</small></span>${icon('chevron')}</button>`,
    )
    .join('')}</div></section>`;
}

function explore() {
  return `<div class="explorer-grid"><div class="explorer-left"><div id="viewer-slot"></div><div class="bench-caption"><span>${icon('info')} Click a marker or select a part below.</span><span>Official exterior · schematic internals</span></div><div id="parts-slot">${partsIndex()}</div></div><aside id="part-detail" class="part-detail" aria-label="Selected part details">${partDetail(selected)}</aside></div><section class="next-chapter"><div><h2>A sensor measures. Software interprets.</h2><p>Start with the hardware, then follow the information into the control system.</p></div><a href="#sensors">Explore its senses ${icon('arrow')}</a></section>`;
}

function sensors() {
  return `<div class="explorer-grid sensor-layout"><div><div id="viewer-slot"></div><div class="sensor-legend"><span><i class="legend-dot lidar-dot"></i>LiDAR: geometry</span><span><i class="legend-dot camera-dot"></i>Camera: appearance</span><span>Schematic coverage, not a measured FOV</span></div><div class="sensor-selector">${parts
    .filter((p) => ['lidar', 'camera', 'imu', 'motors', 'feet'].includes(p.id))
    .map(
      (p) =>
        `<button data-part="${p.id}" class="${selected === p.id ? 'active' : ''}">${icon(p.icon)}${p.title}</button>`,
    )
    .join(
      '',
    )}</div><section class="sensor-story"><h2>From measurements to understanding</h2><div class="sense-flow"><div><span>Measurement</span><b>A cluster of 3D points</b><small>LiDAR measures distances.</small></div>${icon('arrow')}<div><span>Interpretation</span><b>“There is a wall ahead.”</b><small>Perception software interprets it.</small></div>${icon('arrow')}<div><span>Decision</span><b>“Choose another route.”</b><small>A planner selects the next step.</small></div></div><p>A camera can help describe an object; LiDAR can help locate surfaces. Neither alone guarantees that an autonomous action is safe or a route is traversable.</p></section></div><aside id="part-detail" class="part-detail">${partDetail(selected)}</aside></div>`;
}

function capabilityDetail() {
  const c = capabilities.find((c) => c.id === activeCapability);
  return `<div class="capability-heading"><span class="large-part-icon">${icon(c.icon)}</span><div><h2>${c.title}</h2><span class="part-tag">${c.status}</span></div></div><p class="part-intro">${c.intro}</p><p>${c.detail}</p><blockquote>${c.example}</blockquote>${c.motion ? `<button class="primary-button" data-motion="${c.motion}">${icon('play')} Play ${c.motion === 'walk' ? 'walking' : 'posture'} illustration</button><p class="fine-print">An 8-second joint animation, not a physics simulation or measured gait. You can stop it at any time.</p>` : `<a class="text-link" href="#${c.part === 'lidar' || c.part === 'camera' ? 'sensors' : 'explore'}" data-jump-part="${c.part}">Explore the relevant hardware ${icon('arrow')}</a>`}${refs(c.sources)}`;
}
function abilities() {
  return `<div class="capability-layout"><div class="capability-list" aria-label="Robot capabilities">${capabilities.map((c) => `<button data-capability="${c.id}" class="capability-row ${activeCapability === c.id ? 'active' : ''}" aria-pressed="${activeCapability === c.id}">${icon(c.icon)}<span><b>${c.title}</b><small>${c.status}</small></span>${icon('chevron')}</button>`).join('')}</div><div class="capability-stage"><div id="viewer-slot"></div><section id="capability-detail" class="capability-detail">${capabilityDetail()}</section></div></div><div class="plain-note">${icon('info')}Availability and limits depend on firmware, hardware, mode and environment. This explorer does not operate your robot.</div>`;
}

function software() {
  const l = layers.find((l) => l.id === activeLayer);
  return `<div class="software-layout"><section class="system-diagram"><h2>A request travels down.<br>Feedback travels back.</h2><p>The boundary between your software and the robot matters more than where the computer is mounted.</p><div class="layer-stack">${layers.map((x, i) => `<button data-layer="${x.id}" class="layer-button ${x.id === activeLayer ? 'active' : ''}" aria-pressed="${x.id === activeLayer}"><span class="layer-icon">${icon(x.icon)}</span><span><b>${x.title}</b><small>${x.subtitle}</small></span><span class="location-label">${i < 2 ? 'External host' : 'On the Go2'}</span>${icon('chevron')}</button>${i < 3 ? `<div class="layer-arrows"><span>↓ ${['Typed tool call', 'Supported SDK request', 'Joint control'][i]}</span><span>${['Task result', 'Robot state', 'Sensor feedback'][i]} ↑</span></div>` : ''}`).join('')}</div><div class="loop-footnote">${icon('reset')} Fast balance and joint coordination stay with the robot controller.</div></section><aside class="software-detail"><span class="large-part-icon">${icon(l.icon)}</span><h2>${l.title}</h2><p class="part-intro">${l.body}</p><div class="example-block"><h3>Example</h3><p>${l.example}</p></div>${refs(l.sources)}<div class="control-comparison"><h3>Two different levels of control</h3><div><b>High-level</b><p>Request a supported action. Unitree handles the joint coordination.</p></div><div><b>Low-level</b><p>Command individual joints. Your controller must handle stable motion.</p></div></div></aside></div><section class="interface-section"><h2>What moves across the interface</h2><div class="table-scroll"><table><thead><tr><th>Surface</th><th>What it means</th><th>Common misunderstanding</th></tr></thead><tbody><tr><td>SportClient</td><td>Requests for supported body motions</td><td>A velocity command is not a navigation goal.</td></tr><tr><td>SportModeState</td><td>Estimated body state, gait and velocity</td><td>A position estimate is not necessarily a map location.</td></tr><tr><td>LowState / MotorState</td><td>Joint, IMU, battery and related telemetry</td><td>A schema field is not proof of a fitted sensor.</td></tr><tr><td>Camera / LiDAR interface</td><td>Images and point clouds through available services</td><td>Access and transport must be verified on your robot.</td></tr><tr><td>ROS 2 / DDS</td><td>Structured communication and robotics tooling</td><td>Middleware alone is not an autonomous navigation system.</td></tr></tbody></table></div>${refs(['sport', 'state', 'low', 'motor', 'ros'])}</section><section class="simulation-note"><div>${icon('cube')}<h2>What about simulation?</h2></div><p>Unitree’s MuJoCo project can help test controllers. This browser model only illustrates anatomy and joint movement; it does not simulate balance, collisions, contact forces or real sensor data. Stock services and sensors need separate testing.</p>${refs(['sim'])}</section>`;
}

const scenarios = {
  status: {
    label: 'Read robot status',
    prompt: '“How is the robot doing?”',
    tool: 'robot_status()',
    stage: 'Read-only starting point',
    steps: [
      'OpenClaw selects a status tool.',
      'Your bridge reads fresh, verified telemetry.',
      'It reports battery, operating state and faults.',
    ],
    result: 'Proposed result: a timestamped status summary. No movement.',
    note: 'The tool name is an example to implement, not an existing Unitree or OpenClaw API.',
  },
  vision: {
    label: 'Describe a scene',
    prompt: '“What is in front of you?”',
    tool: 'robot_snapshot()',
    stage: 'Read-only perception',
    steps: [
      'OpenClaw selects a snapshot tool.',
      'The bridge captures an image through verified camera access.',
      'A vision model returns observations with uncertainty.',
    ],
    result: 'Proposed result: an image and scene description. No movement.',
    note: 'The camera captures images. A separate vision model provides the description.',
  },
  move: {
    label: 'Request bounded motion',
    prompt: '“Move forward a little.”',
    tool: 'robot_move_bounded(…)',
    stage: 'Later, supervised motion',
    steps: [
      'OpenClaw proposes a typed action with explicit limits.',
      'A local bridge validates state, authorization and configured bounds.',
      'It manages the supported motion request, heartbeat, cancellation and completion.',
    ],
    result:
      'Proposed result: completion or a reported rejection. Loss of valid input triggers the configured stop path.',
    note: 'Do not make a language-model response the timing source for balance or the only way to stop. A StopMove request is not a physical emergency stop.',
  },
  navigate: {
    label: 'Navigate to a room',
    prompt: '“Go to the kitchen.”',
    tool: 'navigate_to(waypoint)',
    stage: 'Separate navigation project',
    steps: [
      'A named waypoint must resolve in an existing map.',
      'Localization and a planner must produce a valid route.',
      'A navigation service manages execution, obstacles and failures.',
    ],
    result:
      'Prerequisite: a working, tested navigation stack. The base SDK alone does not provide this tool.',
    note: 'This is a later capability. A room name cannot be converted directly into a single velocity request.',
  },
};
function scenarioDetail() {
  const s = scenarios[clawScenario];
  return `<div class="scenario-status">${s.stage}</div><blockquote>${s.prompt}</blockquote><code>${s.tool}</code><ol>${s.steps.map((x) => `<li>${x}</li>`).join('')}</ol><div class="scenario-result">${icon('arrow')}<p>${s.result}</p></div><p class="fine-print">${s.note}</p>`;
}
function openclaw() {
  return `<section class="integration-intro"><p class="integration-lead">The Go2 handles its own balance.<br>OpenClaw would give it a way to understand your requests.</p><p>This example places the assistant on a separate computer. It illustrates an architecture only. Nothing here connects to a robot or sends commands.</p></section><section class="integration-map" aria-label="Proposed OpenClaw architecture"><div class="external-host"><div class="host-label">${icon('chip')} YOUR EXTERNAL COMPUTER <span>For example, a supported Linux host</span></div><div class="host-inner"><div class="architecture-node">${icon('chat')}<h2>OpenClaw</h2><p>Conversation, task planning<br>and tool selection</p><small>Assistant framework</small></div><div class="connector">${icon('arrow')}<span>Typed calls<br>& results</span></div><div class="architecture-node bridge-node">${icon('plug')}<h2>Custom Go2 bridge</h2><p>Validation, status, timeouts<br>and SDK translation</p><small>You build this component</small></div></div></div><div class="network-connector">${icon('arrow')}<span>Supported<br>robot network</span></div><div class="robot-host"><div class="host-label">ON YOUR GO2</div><div class="architecture-node">${icon('joint')}<h2>Unitree controller</h2><p>Motion services, balance,<br>actuators and feedback</p><small>Existing robot system</small></div></div></section><div class="integration-lower"><section class="scenario-section"><h2>Trace a request</h2><p>Choose a scenario to see which pieces would be needed.</p><div class="scenario-tabs" aria-label="Integration scenarios">${Object.entries(
    scenarios,
  )
    .map(
      ([id, s]) =>
        `<button data-scenario="${id}" class="${clawScenario === id ? 'active' : ''}" aria-pressed="${clawScenario === id}">${s.label}</button>`,
    )
    .join(
      '',
    )}</div><div id="scenario-detail">${scenarioDetail()}</div></section><section class="integration-path"><h2>A sensible build order</h2><div class="build-step"><span>1</span><div><h3>Learn & identify</h3><p>Confirm hardware, firmware and the supported SDK connection.</p></div></div><div class="build-step"><span>2</span><div><h3>Read before moving</h3><p>Build status and snapshot tools on the external computer.</p></div></div><div class="build-step"><span>3</span><div><h3>Test a bounded action</h3><p>Use supervised requests with local checks and an independent stop procedure.</p></div></div><div class="build-step"><span>4</span><div><h3>Add navigation separately</h3><p>Introduce mapping, localization and route execution only when needed.</p></div></div><div class="integration-footnote">A skill describes how to use capabilities. A plugin or service supplies executable tools. Instructions alone do not connect OpenClaw to the robot.</div>${refs(['claw', 'tools', 'plugin', 'stability'])}</section></div>`;
}

function reference() {
  return `<div class="reference-top"><section class="configuration-section"><h2>Hardware notes</h2><p>Use these fields to record the options fitted to your robot. The guide cannot detect hardware.</p><dl class="known-config"><div><dt>Model</dt><dd>Unitree Go2 EDU</dd></div><div><dt>Jetson expansion</dt><dd>Optional</dd></div><div><dt>Proposed OpenClaw host</dt><dd>External computer</dd></div></dl><div class="config-fields"><label>LiDAR generation<select id="config-lidar"><option value="unknown">Not confirmed</option><option value="l1">L1</option><option value="l2">L2</option></select></label><label>Fitted battery<select id="config-battery"><option value="unknown">Not confirmed</option><option value="8000">8,000 mAh</option><option value="15000">15,000 mAh</option></select></label><label>Physical foot-force sensors<select id="config-force"><option value="unknown">Not confirmed</option><option value="yes">Fitted</option><option value="no">Not fitted</option></select></label></div><p class="fine-print">Saved only in this browser. Depth cameras, arms, external LiDAR, GPS, cellular and audio hardware are not assumed. Check your package and labels.</p></section><section class="learning-list"><h2>Before you build</h2><p>Use this as a personal learning checklist.</p><div class="checklist">${tasks.map(([id, t]) => `<label><input type="checkbox" data-task="${id}" ${completed.includes(id) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div><span id="checklist-progress">${completed.length} of ${tasks.length} understood</span></section></div><section class="glossary-section"><h2>A small robotics dictionary</h2><div class="glossary">${glossary.map(([a, b]) => `<details><summary>${a}${icon('plus')}</summary><p>${b}</p></details>`).join('')}</div></section><section class="references-section"><h2>Follow the sources</h2><p>These references describe a range of hardware and software versions. Check your own model and firmware before relying on a feature.</p><div class="source-list">${Object.entries(
    sources,
  )
    .map(
      ([id, s]) =>
        `<article id="source-${id}"><span>${s.publisher}</span><div><h3><a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.title}${icon('external')}</a></h3><p>${s.note}</p></div></article>`,
    )
    .join(
      '',
    )}</div><div class="reference-bottom"><p>Model geometry: Unitree MuJoCo revision <code>1eb6642</code>, BSD-3-Clause. <a href="./model/LICENSE.txt" target="_blank" rel="noopener noreferrer">License</a> · <a href="./model/provenance.json" target="_blank" rel="noopener noreferrer">Asset provenance</a>. Font: Manrope, SIL Open Font License. <a href="./NOTICES.txt" target="_blank" rel="noopener noreferrer">All licenses</a></p><p>This independent guide is educational. It has no connection to a robot, and shows no live telemetry. Joint animations, coverage volumes and internal markers are illustrative.</p></div></section>`;
}

function selectPart(id) {
  if (route === 'quiz') return quizAction(viewer, 'answer', id);
  if (!parts.some((p) => p.id === id)) return;
  const focused = document.activeElement,
    focusPart = focused?.closest('.parts-grid') ? focused.dataset.part : null;
  const focusStep = focused?.closest('.part-stepper')
    ? [...focused.parentElement.children].indexOf(focused)
    : -1;
  selected = id;
  viewer?.setSelected(id);
  if ($('#part-detail')) $('#part-detail').innerHTML = partDetail(id);
  if ($('#parts-slot')) $('#parts-slot').innerHTML = partsIndex();
  if (focusPart) $(`.parts-grid [data-part="${focusPart}"]`)?.focus({ preventScroll: true });
  if (focusStep >= 0)
    document.querySelectorAll('.part-stepper button')[focusStep]?.focus({ preventScroll: true });
  document
    .querySelectorAll('.sensor-selector button')
    .forEach((b) => b.classList.toggle('active', b.dataset.part === id));
  $('#announcer').textContent = `Selected ${parts.find((p) => p.id === id).title}. Explanation updated.`;
}
function render() {
  route = location.hash.slice(1) || 'explore';
  if (!Object.hasOwn(titles, route)) route = 'explore';
  viewerWrap.remove();
  if (viewer) {
    viewer.stop();
    viewerWrap.querySelector('#motion-note').hidden = true;
  }
  $('#page-title').textContent = titles[route][0];
  $('#page-description').textContent = titles[route][1];
  $('#crumb').textContent = routes.find((r) => r[0] === route)[2];
  document.title = `${routes.find((r) => r[0] === route)[2]} — Go2 field guide`;
  document.querySelectorAll('[data-nav]').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === route);
    if (a.dataset.nav === route) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  const views = { explore, quiz, sensors, capabilities: abilities, software, openclaw, reference };
  $('#page-content').innerHTML = views[route]();
  if ($('#viewer-slot')) {
    $('#viewer-slot').append(viewerWrap);
    if (!viewer) viewer = new RobotViewer($('#robot-canvas'), selectPart);
    viewer.toggleCoverage(route === 'sensors');
    $('#coverage-toggle').setAttribute('aria-pressed', String(route === 'sensors'));
    $('#model-note').hidden = route !== 'sensors';
    if (route === 'quiz') syncQuiz(viewer);
    else {
      viewer.setQuizMarkers(null);
      viewer.setSelected(selected);
    }
    requestAnimationFrame(() => viewer.resize());
  }
  document.querySelectorAll('.table-scroll').forEach((t) => {
    t.tabIndex = 0;
    t.setAttribute('role', 'region');
    t.setAttribute('aria-label', 'Software interface comparison');
  });
  if (route === 'reference') {
    for (const key of ['lidar', 'battery', 'force']) $(`#config-${key}`).value = config[key];
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-quiz], [data-answer]');
  if (route === 'quiz' && button) {
    quizAction(viewer, button.dataset.quiz ?? 'answer', button.dataset.answer);
    return;
  }
  const p = e.target.closest('[data-part]');
  if (p) {
    selectPart(p.dataset.part);
    return;
  }
  const f = e.target.closest('[data-filter]');
  if (f) {
    category = f.dataset.filter;
    $('#parts-slot').innerHTML = partsIndex();
    $(`[data-filter="${category}"]`)?.focus({ preventScroll: true });
    return;
  }
  const v = e.target.closest('[data-view]');
  if (v) {
    viewer?.view(v.dataset.view);
    document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('active', b === v));
    return;
  }
  const c = e.target.closest('[data-capability]');
  if (c) {
    activeCapability = c.dataset.capability;
    viewer?.stop();
    $('#motion-note').hidden = true;
    const cap = capabilities.find((x) => x.id === activeCapability);
    selectPart(cap.part);
    $('#capability-detail').innerHTML = capabilityDetail();
    document.querySelectorAll('[data-capability]').forEach((b) => {
      b.classList.toggle('active', b === c);
      b.setAttribute('aria-pressed', String(b === c));
    });
    return;
  }
  const motion = e.target.closest('[data-motion]');
  if (motion) {
    viewer?.play(motion.dataset.motion);
    $('#motion-note').hidden = false;
    $('#announcer').textContent = 'Playing an illustrative 8-second animation. No robot connected.';
    return;
  }
  const layer = e.target.closest('[data-layer]');
  if (layer) {
    activeLayer = layer.dataset.layer;
    render();
    $(`[data-layer="${activeLayer}"]`)?.focus({ preventScroll: true });
    return;
  }
  const scenario = e.target.closest('[data-scenario]');
  if (scenario) {
    clawScenario = scenario.dataset.scenario;
    $('#scenario-detail').innerHTML = scenarioDetail();
    document.querySelectorAll('[data-scenario]').forEach((b) => {
      b.classList.toggle('active', b === scenario);
      b.setAttribute('aria-pressed', String(b === scenario));
    });
    return;
  }
  const jump = e.target.closest('[data-jump-part]');
  if (jump) selectPart(jump.dataset.jumpPart);
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'coverage-toggle') {
    const active = b.getAttribute('aria-pressed') !== 'true';
    viewer?.toggleCoverage(active);
    b.setAttribute('aria-pressed', String(active));
    $('#model-note').hidden = !active;
  }
  if (b.id === 'explode-toggle') {
    const active = b.getAttribute('aria-pressed') !== 'true';
    viewer?.toggleExploded(active);
    b.setAttribute('aria-pressed', String(active));
  }
  if (b.id === 'label-toggle') {
    const active = b.getAttribute('aria-pressed') !== 'true';
    viewer?.toggleLabels(active);
    b.setAttribute('aria-pressed', String(active));
    b.setAttribute('aria-label', active ? 'Hide part labels' : 'Show part labels');
  }
  if (b.id === 'zoom-in') viewer?.zoom(0.85);
  if (b.id === 'zoom-out') viewer?.zoom(1.18);
  if (b.id === 'reset-view') {
    viewer?.view('perspective');
    document
      .querySelectorAll('[data-view]')
      .forEach((x) => x.classList.toggle('active', x.dataset.view === 'perspective'));
  }
  if (b.id === 'stop-motion') {
    viewer?.stop();
    $('#motion-note').hidden = true;
  }
});
document.addEventListener('change', (e) => {
  if (e.target.matches('[id^="config-"]')) {
    config[e.target.id.replace('config-', '')] = e.target.value;
    save('go2-explorer-config', config);
    $('#announcer').textContent = 'Hardware note saved in this browser.';
  }
  if (e.target.dataset.task) {
    const id = e.target.dataset.task;
    completed = completed.filter((t) => t !== id);
    if (e.target.checked) completed.push(id);
    save('go2-explorer-checklist', completed);
    $('#checklist-progress').textContent = `${completed.length} of ${tasks.length} understood`;
  }
});
viewerWrap.addEventListener('motionend', () => ($('#motion-note').hidden = true));
window.addEventListener('hashchange', render);
window.addEventListener('beforeunload', () => viewer?.dispose());
render();
