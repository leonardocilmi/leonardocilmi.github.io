(function () {

var sectionLinks = Array.from(document.querySelectorAll('.section-links a'));
if (!sectionLinks.length) return;
var projectSections = sectionLinks.map(function(link) { return document.querySelector(link.hash); });
var navFramePending = false;
function updateSectionNavigation() {
  navFramePending = false;
  var nav = document.querySelector('.topnav');
  var readingLine = Math.max(nav.getBoundingClientRect().bottom + 100, window.innerHeight * 0.33);
  var active = -1;
  projectSections.forEach(function(section, index) {
    var bounds = section.getBoundingClientRect();
    var nextSection = projectSections[index + 1];
    var end = nextSection ? nextSection.getBoundingClientRect().top : bounds.bottom;
    if (bounds.top <= readingLine && end > readingLine) active = index;
  });
  sectionLinks.forEach(function(link, index) {
    if (index === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function queueSectionNavigation() {
  if (!navFramePending) {
    navFramePending = true;
    requestAnimationFrame(updateSectionNavigation);
  }
}
window.addEventListener('scroll', queueSectionNavigation, {passive: true});
window.addEventListener('resize', queueSectionNavigation);
window.addEventListener('load', queueSectionNavigation);
updateSectionNavigation();
sectionLinks.forEach(function(link) {
  link.addEventListener('click', function(event) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var target = document.querySelector(link.hash);
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    history.pushState(null, '', link.getAttribute('href'));
    target.scrollIntoView({behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start'});
  });
});

})();
