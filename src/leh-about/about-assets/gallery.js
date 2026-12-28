(() => {
  const dialog = document.querySelector('dialog')
  if (!dialog || !dialog.showModal) return
  const photos = Array.from(document.querySelectorAll('.photo'))
  const large = dialog.querySelector('#large')
  const stage = dialog.querySelector('.stage')
  let current = 0, trigger, start
  function show(index) {
    current = (index + photos.length) % photos.length
    const item = photos[current]
    large.alt = item.querySelector('img').alt
    large.src = item.querySelector('img').src
    dialog.querySelector('#announce').textContent = (current + 1) + ' of ' + photos.length + '. ' + large.alt
  }
  photos.forEach((photo, index) => photo.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    trigger = photo
    show(index)
    dialog.showModal()
  }))
  dialog.querySelector('.prev').addEventListener('click', () => show(current - 1))
  dialog.querySelector('.next').addEventListener('click', () => show(current + 1))
  dialog.querySelector('.close').addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', () => {
    start = null
    trigger?.focus({preventScroll: true})
  })
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      show(current + (event.key === 'ArrowLeft' ? -1 : 1))
    }
  })
  stage.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null
  }, {passive:true})
  stage.addEventListener('touchcancel', () => { start = null })
  stage.addEventListener('touchend', event => {
    if (!start) return
    const end = event.changedTouches[0]
    const dx = end.clientX - start.clientX, dy = end.clientY - start.clientY
    if (Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(dy)) show(current + (dx > 0 ? -1 : 1))
    start = null
  }, {passive:true})
})()
