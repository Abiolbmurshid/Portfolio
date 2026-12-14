const learners = [
  { id: 'S-001', name: 'Abiola Murshid', course: 'Web foundations', level: 'Beginner', initials: 'AM', color: 'mint' },
  { id: 'S-002', name: 'Amara Okafor', course: 'Python basics', level: 'Beginner', initials: 'AO', color: 'blue' },
  { id: 'S-003', name: 'Chinedu Eze', course: 'React components', level: 'Practising', initials: 'CE', color: 'peach' },
  { id: 'S-004', name: 'Zainab Bello', course: 'JavaScript essentials', level: 'Practising', initials: 'ZB', color: 'lilac' },
  { id: 'S-005', name: 'Tunde Adeyemi', course: 'HTML & CSS', level: 'Beginner', initials: 'TA', color: 'yellow' },
  { id: 'S-006', name: 'Fatima Musa', course: 'Building with Django', level: 'Practising', initials: 'FM', color: 'mint' },
];

const courseFilters = ['All learners', 'Web foundations', 'Python basics', 'React components'];
const cards = document.querySelector('#cards');
const search = document.querySelector('#search');
const filters = document.querySelector('#filters');
const empty = document.querySelector('#empty');
let activeCourse = 'All learners';

function makeCard(learner) {
  const article = document.createElement('article');
  article.className = 'student-card';
  const top = document.createElement('div');
  top.className = 'card-top';
  const avatar = document.createElement('span');
  avatar.className = `avatar ${learner.color}`;
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = learner.initials;
  const id = document.createElement('span');
  id.className = 'id';
  id.textContent = learner.id;
  top.append(avatar, id);

  const name = document.createElement('h3');
  name.textContent = learner.name;
  const course = document.createElement('p');
  course.textContent = learner.course;
  const bottom = document.createElement('div');
  bottom.className = 'card-bottom';
  const dot = document.createElement('span');
  dot.className = 'level-dot';
  bottom.append(dot, document.createTextNode(learner.level));
  const arrow = document.createElement('span');
  arrow.className = 'card-arrow';
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = '↗';
  bottom.append(arrow);
  article.append(top, name, course, bottom);
  return article;
}

function render() {
  const query = search.value.trim().toLowerCase();
  const shown = learners.filter((learner) => {
    const matchesQuery = `${learner.name} ${learner.course} ${learner.id}`.toLowerCase().includes(query);
    return matchesQuery && (activeCourse === 'All learners' || learner.course === activeCourse);
  });
  cards.replaceChildren(...shown.map(makeCard));
  empty.hidden = shown.length > 0;
}

for (const course of courseFilters) {
  const button = document.createElement('button');
  button.className = course === activeCourse ? 'filter active' : 'filter';
  button.type = 'button';
  button.textContent = course;
  button.setAttribute('aria-pressed', String(course === activeCourse));
  button.addEventListener('click', () => {
    activeCourse = course;
    for (const filter of filters.children) {
      const selected = filter.textContent === course;
      filter.classList.toggle('active', selected);
      filter.setAttribute('aria-pressed', String(selected));
    }
    render();
  });
  filters.append(button);
}

search.addEventListener('input', render);
document.querySelector('#reset').addEventListener('click', () => {
  search.value = '';
  activeCourse = 'All learners';
  for (const filter of filters.children) {
    const selected = filter.textContent === activeCourse;
    filter.classList.toggle('active', selected);
    filter.setAttribute('aria-pressed', String(selected));
  }
  render();
});

render();
