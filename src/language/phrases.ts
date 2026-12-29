import dictionary from '../../language/dictionary.json' with {type:'json'}

const nouns=new Set(dictionary.nouns.map(e=>e.form))
const properties=new Set(dictionary.properties.map(e=>e.form))
for(const {form} of dictionary.derivatives){
  if(form.includes('ə')) properties.add(form)
  else nouns.add(form)
}
const owners=new Set(['mi',...dictionary.personMarkers.map(e=>e.form)])
const numbers=new Set(dictionary.numbers.map(e=>e.form))
const articles=new Set(['le','re','la','ra','lo','ro','lə','rə','ʃi','ʃu'])
const relations=new Set(dictionary.relations.map(e=>e.form))
const aspects=new Set(['ki','ku','kə'])
const modals=new Set(['se','ze'])
const degrees=new Set(['fa','fo'])
const other=new Set([...dictionary.links,...dictionary.particles,...dictionary.questionWords].map(e=>e.form))

// Local cues, not a sentence parser. Leave an uncertain boundary open for the writer.
export function joinsPhrase(left:string,right:string){
  const nominal=nouns.has(right)||articles.has(right)||numbers.has(right)
  if(articles.has(left)||numbers.has(left)) return numbers.has(right)||nouns.has(right)
  if(nouns.has(left)||properties.has(left)){
    return nominal||properties.has(right)||degrees.has(right)||owners.has(right)
  }
  if(relations.has(left)||left==='fe') return nominal||owners.has(right)
  if(left==='və'||degrees.has(left)) return properties.has(right)
  if(modals.has(left)&&aspects.has(right)) return true
  if(modals.has(left)||aspects.has(left)){
    // Inflected verbs are not dictionary entries. Exclude known non-verbs.
    return !nominal&&!owners.has(right)&&!properties.has(right)&&!relations.has(right)&&!other.has(right)
  }
  return false
}
