// Subject-independent discovery for authored material, real labs, and planned topics.
const normalize = value => String(value ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function searchCurriculum(data, labs, query) {
  const words = normalize(query).split(' ').filter(Boolean);
  if (!words.length) return {lessons:[], labs:[], planned:[]};
  const matches = (...fields) => {
    const haystack = normalize(fields.join(' '));
    return words.every(word => haystack.includes(word));
  };
  // Search authored explanatory text, but never quiz answers, feedback,
  // private evidence or separate solutions. Keep exact and title hits above body hits.
  const phrase = words.join(' ');
  const lessons = data.lessons.map((lesson,index) => {
    const title = normalize(lesson.title);
    const objectives = Array.isArray(lesson.objectives) ? lesson.objectives : [];
    const mechanism = Array.isArray(lesson.mentalModel) ? lesson.mentalModel : [];
    const rank = title===phrase ? 0 : matches(lesson.title) ? 1 :
      matches(lesson.title,...objectives) ? 2 :
      matches(lesson.title,...objectives,lesson.definition,lesson.firstPrinciples,...mechanism) ? 3 : null;
    return {lesson,index,rank};
  }).filter(hit=>hit.rank!==null).sort((a,b)=>a.rank-b.rank||a.index-b.index).map(hit=>hit.lesson);
  return {
    lessons,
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

// Question prompts are public on Analyze; never index choices, answers or feedback.
export function searchQuestions(data,query){
  const words=normalize(query).split(' ').filter(Boolean);
  if(!words.length)return [];
  return data.lessons.filter(l=>typeof l.question==='string'&&l.question.trim()&&words.every(w=>normalize(l.question).includes(w)))
    .map(l=>({lesson:l.id,title:l.title,question:l.question}));
}

// Lab registry may place an actual exercise in any valid lesson section.
export function labHref(entry) {
  return lessonHref(entry.lesson,lessonSections.includes(entry.section)?entry.section:'practice');
}
