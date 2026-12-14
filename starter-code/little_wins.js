const button = document.querySelector('#add');
const input = document.querySelector('#task');
const list = document.querySelector('#list');
button.addEventListener('click', () => {
  const item = document.createElement('li');
  item.textContent = input.value.trim();
  if (item.textContent) list.append(item);
  input.value = '';
});
