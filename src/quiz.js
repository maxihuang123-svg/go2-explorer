import { parts } from './data.js';
import { icon } from './icons.js';

// All choices have a numbered marker on the model. The same questions
// can be completed using the text buttons, even without WebGL.
const questions = [
  {
    prompt: 'A box blocks the hallway. Which part can measure the distance to its surface?',
    choices: ['camera', 'lidar', 'imu'],
    answer: 'lidar',
    why: 'LiDAR measures ranges and produces a cloud of 3D points. Software can use those points to locate the box.',
  },
  {
    prompt: 'One leg is getting warm. Where would you look for a joint temperature reading?',
    choices: ['motors', 'feet', 'battery'],
    answer: 'motors',
    why: 'The actuators move the joints and report motor feedback, including temperature, angle and speed.',
  },
  {
    prompt: 'The robot leans sideways on a slope. Which part senses its body rotating?',
    choices: ['feet', 'camera', 'imu'],
    answer: 'imu',
    why: 'The body IMU measures angular velocity and acceleration. The controller combines those readings with other feedback to estimate tilt.',
  },
  {
    prompt: 'Two identical boxes have different labels. Which part provides an image of the lettering?',
    choices: ['lidar', 'camera', 'compute'],
    answer: 'camera',
    why: 'The front camera captures the visible text. Reading it takes another step, such as running a text recognition model.',
  },
  {
    prompt: 'A foot lands on a mat. Where could an optional force sensor measure contact directly?',
    choices: ['feet', 'imu', 'motors'],
    answer: 'feet',
    why: 'A fitted foot sensor measures contact at the ground. Motor feedback can help estimate contact indirectly. Hardware varies by package.',
  },
  {
    prompt: 'Your program requests a walk. Which system coordinates the individual legs?',
    choices: ['ports', 'motors', 'compute'],
    answer: 'compute',
    why: 'The development connection carries the request. Onboard control coordinates the legs, and the joint actuators produce the motion.',
  },
];
const part = (id) => parts.find((p) => p.id === id);
let round = questions;
let answers = [];
let index = 0;
const correct = (q, i) => answers[i] === q.answer;
const missed = () => round.filter((q, i) => !correct(q, i));
const current = () => round[index];

export function quiz() {
  return `<div class="quiz-layout"><section id="quiz-panel" aria-label="Robot quiz">${panel()}</section>
    <div class="quiz-model"><div id="viewer-slot"></div>
    <p>Markers show approximate locations.</p></div></div>`;
}

function panel() {
  const q = current();
  const choice = answers[index];
  if (!q) {
    const wrong = missed();
    return `<span class="quiz-kicker">Round complete</span>
      <h2 tabindex="-1">${round.length - wrong.length} of ${round.length} correct</h2>
      <ul class="quiz-summary">${round.map((item, i) => `<li>${icon(correct(item, i) ? 'check' : 'reset')}
        <div><b>${part(item.answer).title}</b><small>${correct(item, i) ? 'Correct' : 'You chose ' + part(answers[i]).title}</small></div></li>`).join('')}</ul>
      ${wrong.length ? `<button class="quiz-primary" data-quiz="retry">Retry missed (${wrong.length}) ${icon('arrow')}</button>` : ''}
      <button class="quiz-secondary" data-quiz="restart">${icon('reset')} Play all six again</button>`;
  }
  return `<div class="quiz-kicker"><span>Question ${index + 1} of ${round.length}</span>
      <span>${round.filter(correct).length} correct</span></div>
    <div class="quiz-steps" aria-hidden="true">${round.map((item, i) =>
      `<i class="${answers[i] ? (correct(item, i) ? 'right' : 'miss') : (index === i ? 'now' : '')}"></i>`).join('')}</div>
    <h2 tabindex="-1">${q.prompt}</h2>
    <div class="quiz-options">${q.choices.map((id) => {
      const p = part(id);
      const mark = choice && (q.answer === id ? 'right' : choice === id ? 'miss' : '');
      return `<button data-answer="${id}" class="${mark || ''}" ${choice ? 'disabled' : ''}>
        <span>${p.number}</span>${p.title}${mark ? icon(mark === 'right' ? 'check' : 'close') : ''}</button>`;
    }).join('')}</div>
    ${choice ? `<div id="quiz-feedback" tabindex="-1"><h3>${choice === q.answer ? 'Correct' : 'Correct answer'} · ${part(q.answer).title}</h3>
      <p>${q.why}</p></div>
      <button class="quiz-primary" data-quiz="next">${index + 1 === round.length ? 'See results' : 'Next question'} ${icon('arrow')}</button>` : ''}
    ${index || choice || round !== questions ? '<button class="quiz-secondary" data-quiz="restart">Start over</button>' : ''}`;
}

export function syncQuiz(viewer) {
  const q = current();
  viewer.setQuizMarkers(q?.choices ?? [], !!answers[index]);
  viewer.setSelected(answers[index] ? q.answer : null);
}

export function quizAction(viewer, action, id) {
  if (action === 'answer') {
    if (!current()?.choices.includes(id) || answers[index]) return;
    answers[index] = id;
  } else if (action === 'next' && answers[index]) {
    index++;
  } else if (action === 'restart' || action === 'retry') {
    round = action === 'retry' ? missed() : questions;
    index = 0;
    answers = [];
  } else return;
  const container = document.getElementById('quiz-panel');
  container.innerHTML = panel();
  syncQuiz(viewer);
  const target = container.querySelector('#quiz-feedback') ?? container.querySelector('h2');
  target.focus({ preventScroll: true });
  const bounds = target.getBoundingClientRect();
  if (bounds.top < 78 || bounds.bottom > innerHeight - 60) target.scrollIntoView({ block: 'center' });
}
