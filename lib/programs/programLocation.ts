import type {CatalogProgram} from './programTaxonomy';
export type ProgramLocationKind='home'|'gym'|'outdoors'|'pool'|'court'|'track'|'travel'|'flexible';
export const anywhereSetting = {kind:'flexible',label:'Anywhere',detail:'No fixed location. Check the space and equipment needed for each session.'} as const;
export const programLocationOptions:Array<{kind:ProgramLocationKind;label:string;detail:string}>=[
 anywhereSetting,
 {kind:'home',label:'Home',detail:'Your chosen home training setting.'},
 {kind:'gym',label:'Commercial gym',detail:'Your chosen equipped gym setting.'},
 {kind:'outdoors',label:'Outdoors',detail:'Your chosen outdoor training setting.'},
 {kind:'pool',label:'Pool',detail:'Your chosen pool training setting.'},
 {kind:'court',label:'Court',detail:'Your chosen court training setting.'},
 {kind:'track',label:'Track',detail:'Your chosen track training setting.'},
 {kind:'travel',label:'Travel-friendly',detail:'Your chosen travel training setting; check space and equipment.'},
];
/** Suggested setting, not a restriction on the member's chosen training location. */
export function programLocation(program:CatalogProgram & {id?:string;preferredLocation?:ProgramLocationKind}):{kind:ProgramLocationKind;label:string;detail:string}{
 if(program.preferredLocation==='flexible')return anywhereSetting;
 if(program.id?.startsWith('custom-'))return programLocationOptions.find(option=>option.kind===program.preferredLocation)??anywhereSetting;
 const title=program.title.toLowerCase(),equipment=(program.equipment||[]).join(' ').toLowerCase(),text=`${title} ${equipment}`;
 const badge=(kind:ProgramLocationKind,label:string,detail:string)=>({kind,label,detail});
 if(/hotel|travel band/.test(title))return badge('travel','Travel-friendly','Designed for travel; check the listed space and portable equipment requirements.');
 if(/dryland|off.bike/.test(title))return /machine|barbell|rack/.test(equipment)?badge('gym','Gym','Best suited to an equipped gym.'):badge('home','Home / gym','Dryland support work; use the listed resistance equipment at home or in a gym.');
 if(/swim|pool/.test(text))return badge('pool','Pool','Requires suitable swimming or water-exercise facilities.');
 if(/tennis|pickleball|basketball|volleyball|racquet/.test(text))return badge('court','Court','Best suited to a court or equivalent clear practice space.');
 if(/track/.test(text))return badge('track','Track','Best suited to a marked track for the programmed distances.');
 if(/golf|football|field|sprint|acceleration|hiking|trail/.test(text))return badge('outdoors','Outdoors','Use a suitable route, field or clear outdoor training area.');
 if(/stationary|rowing machine|elliptical|treadmill|indoor cardio/.test(text))return badge('gym','Indoor cardio','Requires the listed cardio equipment, at a gym or in an equipped home space.');
 if(/running|run.walk|5k|cycling|walking/.test(text))return badge('outdoors','Outdoors','Best suited to a suitable outdoor route; use an indoor equivalent where the program allows it.');
 if(/machine|cable|barbell|rack|leg press/.test(text))return badge('gym','Commercial gym','Best suited to a fully equipped gym; an equivalent home setup can also work.');
 if(/dumbbell|bench|kettlebell/.test(equipment))return badge('home','Home / gym','Use the listed equipment at home or in a gym.');
 if(/band|bodyweight|mobility|stretch|breath|recovery|mat|balance|home|desk/.test(text)||!equipment)return badge('home','Home-friendly','Suitable for a clear home space; check equipment and space requirements.');
 return anywhereSetting;
}
