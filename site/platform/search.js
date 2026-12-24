// Subject-independent discovery for authored material, real labs, and planned topics.
const normalize = value => String(value ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function searchCurriculum(data, labs, query) {
  const words = normalize(query).split(' ').filter(Boolean);
  if (!words.length) return {lessons:[], labs:[], planned:[]};
  const matches = (...fields) => {
    const haystack = normalize(fields.join(' '));
    return words.every(word => haystack.includes(word));
  };
  return {
    lessons: data.lessons.filter(l => matches(l.title, ...l.objectives)),
    labs: labs.filter(l => data.lessons.some(lesson=>lesson.id===l.lesson) && matches(l.title,l.aliases)),
    planned: data.modules.flatMap(m => m.topics.filter(t=>!t.lesson && matches(t.title)).map(t=>({title:t.title,module:m.title})))
  };
}

// Section navigation is presentation state, never learner evidence.
export const lessonSections = Object.freeze(['understand','practice','analyze','demonstrate']);
export function validSection(section) {
  return lessonSections.includes(section) ? section : lessonSections[0];
}
export function sectionLabel(section) {
  const name=validSection(section);
  return name[0].toUpperCase()+name.slice(1);
}
export function lessonHref(id,section) {
  const name=validSection(section);
  return '#'+id+(name==='understand'?'':'/'+name);
}
export function lessonRoute(hash) {
  const value = hash.replace(/^#/,'') || 'home';
  const [id,section,...rest]=value.split('/');
  return section && !rest.length && lessonSections.includes(section)
    ? {id,section}
    : {id:value,section:lessonSections[0]};
}
