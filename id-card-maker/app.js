const form = document.querySelector('#id-form');
const fields = {
  fullName: document.querySelector('#full-name'),
  studentId: document.querySelector('#student-id'),
  className: document.querySelector('#class-name'),
  schoolYear: document.querySelector('#school-year'),
  schoolName: document.querySelector('#school-name'),
};

const card = {
  name: document.querySelector('#card-name'),
  id: document.querySelector('#card-id'),
  className: document.querySelector('#card-class'),
  year: document.querySelector('#card-year'),
  school: document.querySelector('#card-school'),
  mark: document.querySelector('#school-mark'),
};

function initialsForSchool(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : (parts[0] || 'S').slice(0, 2)).toUpperCase();
}

function updateCard() {
  card.name.textContent = fields.fullName.value.trim() || 'Your Name';
  card.id.textContent = fields.studentId.value.trim().toUpperCase() || 'STU-0000';
  card.className.textContent = fields.className.value.trim() || '—';
  card.year.textContent = fields.schoolYear.value.trim() || '—';
  const school = fields.schoolName.value.trim();
  card.school.textContent = school.toUpperCase() || 'YOUR SCHOOL';
  card.mark.textContent = initialsForSchool(school || 'School');
}

Object.values(fields).forEach((input) => input.addEventListener('input', updateCard));

const photoInput = document.querySelector('#photo');
const photoPreview = document.querySelector('#card-photo');
const photoFallback = document.querySelector('#photo-fallback');
const uploadName = document.querySelector('.upload strong');

photoPreview.addEventListener('error', () => {
  photoPreview.removeAttribute('src');
  photoPreview.hidden = true;
  photoFallback.hidden = false;
});

photoInput.addEventListener('change', () => {
  const file = photoInput.files?.[0];
  if (!file) return;
  const nextUrl = URL.createObjectURL(file);
  const test = new Image();
  test.onload = () => {
    // Redraw onto a canvas: shrinks big phone photos and gives a plain data URL that also prints reliably.
    const max = 700;
    const scale = Math.min(1, max / Math.max(test.naturalWidth, test.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(test.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(test.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(test, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(nextUrl);
    photoPreview.src = canvas.toDataURL('image/jpeg', 0.9);
    photoPreview.hidden = false;
    photoFallback.hidden = true;
    uploadName.textContent = file.name;
  };
  test.onerror = () => {
    URL.revokeObjectURL(nextUrl);
    photoInput.value = '';
    uploadName.textContent = 'Choose a photo';
    alert('This image format can not be shown by your browser (iPhone HEIC photos are a common cause). Please use a JPG, PNG or WEBP photo.');
  };
  test.src = nextUrl;
});

document.querySelector('#print-card').addEventListener('click', () => {
  if (!form.reportValidity()) return;
  updateCard();
  window.print();
});

updateCard();
