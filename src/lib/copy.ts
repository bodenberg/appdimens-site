/** Buttons that copy the code beside them (data-copy) or inside them (data-copy-self). */
export function copyButtons() {
  document.addEventListener('click', async (e) => {
    const b = e.target instanceof Element ? e.target.closest<HTMLButtonElement>('[data-copy], [data-copy-self]') : null;
    if (!b) return;
    const code = b.matches('[data-copy]') ? b.parentElement!.querySelector('code')! : b.querySelector('code')!;
    try {
      await navigator.clipboard.writeText(code.textContent!);
    } catch {
      getSelection()?.selectAllChildren(code); // no permission: leave it selected, ready for Ctrl+C
      return;
    }
    b.classList.add('done');
    const say = document.querySelector('#said')!;
    say.textContent = b.dataset.done!;
    setTimeout(() => { b.classList.remove('done'); say.textContent = ''; }, 1500);
  });
}
