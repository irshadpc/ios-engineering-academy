// Subject-independent discovery for authored material, real labs, and planned topics.
const normalize = value => String(value ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
// Keep the original token (URLSession) and expose identifier components
// (URL, Session). Prefix matching supports typing without accidental inner
// matches such as ARC in search or DI in conditions.
const tokens = value => {
  const raw = String(value ?? '');
  const split = raw.replace(/([\p{Ll}\p{N}])([\p{Lu}])/gu,'$1 $2')
    .replace(/([\p{Lu}])([\p{Lu}][\p{Ll}])/gu,'$1 $2');
  return [...new Set([...normalize(raw).split(' '),...normalize(split).split(' ')].filter(Boolean))];
};
const matchesWords = (value,words) => {
  const haystack = tokens(value);
  return words.every(word => haystack.some(token=>token.startsWith(word)));
};

export function searchCurriculum(data, labs, query) {
  const words = normalize(query).split(' ').filter(Boolean);
  if (!words.length) return {lessons:[], labs:[], planned:[]};
  const matches = (...fields) => {
    return matchesWords(fields.join(' '),words);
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
  return data.lessons.filter(l=>typeof l.question==='string'&&l.question.trim()&&matchesWords(l.question,words))
    .map(l=>({lesson:l.id,title:l.title,question:l.question}));
}

// Lab registry may place an actual exercise in any valid lesson section.
export function labHref(entry) {
  return lessonHref(entry.lesson,lessonSections.includes(entry.section)?entry.section:'practice');
}

// Terms are explicit subject metadata, independent of assessments or private records.
export function searchTerms(data,terms,query){
  const words=normalize(query).split(' ').filter(Boolean);
  if(!words.length)return [];
  const phrase=words.join(' ');
  return terms.map((entry,index)=>{
    const term=normalize(entry.term);
    const rank=term===phrase?0:matchesWords(entry.term,words)?1:matchesWords(entry.term+' '+entry.aliases,words)?2:null;
    const lesson=data.lessons.find(l=>l.id===entry.lesson);
    return {entry,index,rank,lesson};
  }).filter(x=>x.rank!==null&&x.lesson).sort((a,b)=>a.rank-b.rank||a.index-b.index)
    .map(({entry,lesson})=>({term:entry.term,definition:entry.definition,lesson:lesson.id,title:lesson.title,section:validSection(entry.section)}));
}

// Project public navigation fields before matching. Support both hyphenated
// and joined spellings, and rank the exact title above longer prefix hits.
export function searchRevisionTopics(topics,query){
  const phrase=normalize(query);
  if(!phrase)return [];
  const words=phrase.split(' ');
  const exact=[],partial=[];
  for(const {id,title,track} of topics){
    if(normalize(title)===phrase)exact.push({id,title,track});
    else if(matchesWords(title+' '+title.replaceAll('-',''),words))partial.push({id,title,track});
  }
  return exact.concat(partial);
}
