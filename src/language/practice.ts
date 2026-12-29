import {parse} from '../renderer/renderer.ts'

export const lessons = [
  {text:'Afen vanir ma.',english:'I love my language.',hint:'The owner comes last. Look for the square with a line above it.',parts:'a + fen · I love    /    vanir · language    /    ma · my'},
  {text:'Afen vanir mo.',english:'I love your language.',hint:'Only the last vowel changes. The line moves below the square.',parts:'a + fen · I love    /    vanir · language    /    mo · your'},
  {text:'Aselo.',english:'I see you.',hint:'One word. The first vowel identifies the speaker, the last identifies the listener.',parts:'a · I    /    sel · see    /    o · you'},
  {text:'Osela.',english:'You see me.',hint:'Swap the two participants without changing the verb.',parts:'o · you    /    sel · see    /    a · me'},
  {text:'Ta osela?',english:'Do you see me?',hint:'Keep the statement intact. Put the question particle first.',parts:'ta · question    /    o + sel + a · you see me'},
  {text:'Faseloʃ.',english:'I don’t see you.',hint:'Negation wraps around the verb. You can type sh for ʃ.',parts:'f … ʃ · not    /    a + sel + o · I see you'},
  {text:'Aʃero.',english:'I hear you.',hint:'Try the root ʃer. The Writer also accepts sher.',parts:'a · I    /    ʃer · hear    /    o · you'},
  {text:'Ta oselmu?',english:'What do you see?',hint:'Replace the object with the word for “what.” Keep it attached.',parts:'ta · question    /    o + sel · you see    /    mu · what'},
  {text:'Asel ka vari.',english:'I see two birds.',hint:'The number goes before the noun. Neither attaches to the verb.',parts:'a + sel · I see    /    ka · two    /    vari · bird'},
  {text:'Lo vari hemen.',english:'The bird sings.',hint:'Use the definite singular article. A separate subject needs no pronoun on the verb.',parts:'lo · the    /    vari · bird    /    hemen · sing'},
  {text:'Pasapet la piri.',english:'I planted a seed.',hint:'The past marker goes before the attached subject. Use the indefinite article.',parts:'p + a + sapet · I planted    /    la · a    /    piri · seed'},
  {text:'Ki akler la vanir nimi.',english:'I’m learning a new language.',hint:'Mark the action as ongoing and put the description after the noun.',parts:'ki · in progress    /    a + kler · I learn    /    la vanir · a language    /    nimi · new'}
]

function words(text:string){
  return text.replace(/[|/]/g,' ').trim().replace(/[.!?]+$/,'').trim().split(/\s+/).map(word=>parse(word).tokens)
}

// Compare sounds, not joined strings: s·h and sh are different letters.
export function firstDifference(input:string,target:string){
  const attempt=words(input),expected=words(target)
  for(let i=0;i<Math.max(attempt.length,expected.length);i++){
    const a=attempt[i],b=expected[i]
    if(!a || !b || a.length!==b.length || a.some((token,j)=>token!==b[j])) return i+1
  }
  return 0
}
