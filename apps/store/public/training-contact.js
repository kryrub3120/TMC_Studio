const form = document.querySelector('[data-training-contact]');
if (form) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const fields = new FormData(form);
    const subject = encodeURIComponent(fields.get('subject').replace(/[\r\n]/g, ' '));
    const message = encodeURIComponent(`${fields.get('body')}\r\n\r\n${fields.get('email')}`);
    const draft = document.createElement('a');
    draft.href = `${form.action}?subject=${subject}&body=${message}`;
    draft.click();
  });
}
